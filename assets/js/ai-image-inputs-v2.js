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
    contentType: file.type,
    cacheControl: "3600",
    upsert: false,
  });
  if (uploadError) throw new Error("The image could not be uploaded. Please try again.");

  const row = {
    id,
    user_id: user.id,
    purpose,
    conversation_id: context.conversationId ?? null,
    message_id: context.messageId ?? null,
    storage_path: path,
    mime_type: file.type,
    byte_size: file.size,
  };
  const { error: insertError } = await supabase.from("ai_attachments").insert(row);
  if (insertError) {
    await supabase.storage.from("ai-inputs").remove([path]);
    throw new Error("The image could not be attached to this AI message.");
  }
  return { id, storagePath: path, mimeType: file.type, byteSize: file.size };
}

/**
 * Call only after the user's text message exists in ai_messages.
 * The database policy verifies that message and conversation belong to the signed-in user.
 */
export async function uploadNextgenChatImage(supabase, file, conversationId, messageId) {
  if (!conversationId || !messageId) throw new Error("Save the chat message before attaching an image.");
  return uploadImageRecord(supabase, file, "nextgen_chat", { conversationId, messageId });
}

/** Upload a temporary source image for Education AI question generation only. */
export async function uploadEducationQuestionImage(supabase, file) {
  return uploadImageRecord(supabase, file, "education_question_generation");
}

/** Remove an image that the user discards before submitting it to an AI. */
export async function removeAiImage(supabase, attachmentId) {
  const user = await requireUser(supabase);
  const { data: row, error } = await supabase.from("ai_attachments")
    .select("id,storage_path").eq("id", attachmentId).eq("user_id", user.id).maybeSingle();
  if (error || !row) return false;
  const { error: storageError } = await supabase.storage.from("ai-inputs").remove([row.storage_path]);
  if (storageError) throw new Error("The image file could not be removed.");
  const { error: rowError } = await supabase.from("ai_attachments").delete()
    .eq("id", row.id).eq("user_id", user.id);
  if (rowError) throw new Error("The image record could not be removed.");
  return true;
}
