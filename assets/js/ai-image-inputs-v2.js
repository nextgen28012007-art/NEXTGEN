const MAX_AI_IMAGE_BYTES = 1024 * 1024;
const ALLOWED_AI_IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const EXTENSIONS = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };

async function requireUser(supabase) {
  const { data, error } = await supabase.auth.getUser();
  if (error || !data?.user) throw new Error("Sign in before uploading an AI image.");
  return data.user;
}

function validateImage(file) {
  if (!file || !ALLOWED_AI_IMAGE_TYPES.has(file.type)) {
    throw new Error("Choose a JPG, PNG, or WebP image.");
  }
  if (file.size < 1 || file.size > MAX_AI_IMAGE_BYTES) {
    throw new Error("AI images must be 1 MB or smaller.");
  }
}

async function uploadImageRecord(supabase, file, purpose, context = {}) {
  validateImage(file);
  const user = await requireUser(supabase);
  const id = crypto.randomUUID();
  const path = `${user.id}/${id}.${EXTENSIONS[file.type]}`;
  const { error: uploadError } = await supabase.storage.from("ai-inputs").upload(path, file, {
    contentType: file.type, cacheControl: "3600", upsert: false,
  });
  if (uploadError) throw new Error("The image could not be uploaded. Please try again.");

  const row = {
    id, user_id: user.id, purpose,
    conversation_id: context.conversationId ?? null,
    message_id: context.messageId ?? null,
    storage_path: path, mime_type: file.type, byte_size: file.size,
  };
  const { error: insertError } = await supabase.from("ai_attachments").insert(row);
  if (insertError) {
    await supabase.storage.from("ai-inputs").remove([path]);
    throw new Error("The image could not be attached to this AI message.");
  }
  return { id, storagePath: path, mimeType: file.type, byteSize: file.size };
}

/** Call only after the user's text message exists in ai_messages. */
export async function uploadNextgenChatImages(supabase, files, conversationId, messageId) {
  if (!conversationId || !messageId) throw new Error("Save the chat message before attaching images.");
  const selected = Array.from(files || []);
  if (!selected.length || selected.length > 4) throw new Error("Choose between 1 and 4 images.");
  const uploaded = [];
  try {
    for (const file of selected) uploaded.push(await uploadImageRecord(supabase, file, "nextgen_chat", { conversationId, messageId }));
    return uploaded;
  } catch (error) {
    for (const item of uploaded) {
      try { await removeAiImage(supabase, item.id); } catch { /* server cleanup can retry */ }
    }
    throw error;
  }
}

export async function uploadNextgenChatImage(supabase, file, conversationId, messageId) {
  const [uploaded] = await uploadNextgenChatImages(supabase, [file], conversationId, messageId);
  return uploaded;
}

/** Upload up to four temporary source images for Education AI question generation only. */
export async function uploadEducationQuestionImages(supabase, files) {
  const selected = Array.from(files || []);
  if (!selected.length || selected.length > 4) throw new Error("Choose between 1 and 4 images.");
  const uploaded = [];
  try {
    for (const file of selected) uploaded.push(await uploadImageRecord(supabase, file, "education_question_generation"));
    return uploaded;
  } catch (error) {
    for (const item of uploaded) {
      try { await removeAiImage(supabase, item.id); } catch { /* server cleanup can retry */ }
    }
    throw error;
  }
}

export async function uploadEducationQuestionImage(supabase, file) {
  const [uploaded] = await uploadEducationQuestionImages(supabase, [file]);
  return uploaded;
}

/** Remove a discarded image; Storage is removed before its database row. */
export async function removeAiImage(supabase, attachmentId) {
  const user = await requireUser(supabase);
  const { data: row, error } = await supabase.from("ai_attachments")
    .select("id,storage_path").eq("id", attachmentId).eq("user_id", user.id).maybeSingle();
  if (error || !row) return false;
  const { error: storageError } = await supabase.storage.from("ai-inputs").remove([row.storage_path]);
  if (storageError) throw new Error("The image file could not be removed; its database record was kept for retry.");
  const { error: rowError } = await supabase.from("ai_attachments").delete()
    .eq("id", row.id).eq("user_id", user.id);
  if (rowError) throw new Error("The image record could not be removed.");
  return true;
}

/** Refresh the server-side 30-minute lease while a conversation is actively open. */
export async function touchAiConversation(supabase, conversationId) {
  const user = await requireUser(supabase);
  const now = new Date().toISOString();
  const expires = new Date(Date.now() + 30 * 60 * 1000).toISOString();
  const { error } = await supabase.from("ai_conversations")
    .update({ last_activity_at: now, expires_at: expires, updated_at: now })
    .eq("id", conversationId).eq("user_id", user.id);
  if (error) throw new Error("The AI conversation session could not be refreshed.");
}

/**
 * Start while a chat is open. Stop the returned lease when the view is closed.
 * UI navigation must await deleteAiConversation before leaving the AI module.
 */
export function startAiConversationLease(supabase, conversationId, intervalMs = 5 * 60 * 1000) {
  let stopped = false;
  const refresh = () => {
    if (!stopped) touchAiConversation(supabase, conversationId).catch((error) => {
      console.warn("AI conversation lease refresh failed:", error);
    });
  };
  refresh();
  const timer = setInterval(refresh, intervalMs);
  return () => { stopped = true; clearInterval(timer); };
}

/**
 * Permanently delete one owned conversation and its Storage objects.
 * If Storage removal fails, keep the DB rows so the server cleanup can retry.
 */
export async function deleteAiConversation(supabase, conversationId) {
  const user = await requireUser(supabase);
  if (!conversationId) return true;

  const { data: rows, error: readError } = await supabase.from("ai_attachments")
    .select("storage_path").eq("conversation_id", conversationId).eq("user_id", user.id);
  if (readError) throw new Error("Could not prepare the conversation's image cleanup.");

  const paths = (rows || []).map((row) => row.storage_path).filter(Boolean);
  for (let i = 0; i < paths.length; i += 100) {
    const { error } = await supabase.storage.from("ai-inputs").remove(paths.slice(i, i + 100));
    if (error) throw new Error("Conversation images could not be removed; chat history was retained for a safe retry.");
  }

  const { error: deleteError } = await supabase.from("ai_conversations")
    .delete().eq("id", conversationId).eq("user_id", user.id);
  if (deleteError) throw new Error("The conversation could not be deleted from the database.");
  return true;
}

/** Alias for explicit exit controls; await this before navigating away. */
export async function closeAiConversation(supabase, conversationId) {
  return deleteAiConversation(supabase, conversationId);
}
