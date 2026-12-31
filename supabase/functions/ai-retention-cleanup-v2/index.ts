import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const BATCH_SIZE = 100;
const DAY_MS = 24 * 60 * 60 * 1000;

Deno.serve(async (req: Request) => {
  if (req.method !== "POST") return new Response("Method not allowed", { status: 405 });
  const suppliedSecret = req.headers.get("x-ai-retention-secret");
  const url = Deno.env.get("SUPABASE_URL");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!suppliedSecret || !url || !serviceKey) return new Response("Unauthorized", { status: 401 });

  const admin = createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: authorized, error: authorizationError } = await admin.rpc("ai_retention_authorize", {
    p_secret: suppliedSecret,
  });
  if (authorizationError || authorized !== true) return new Response("Unauthorized", { status: 401 });
  const report = { conversationsDeleted: 0, educationImagesDeleted: 0, orphanImagesDeleted: 0, failures: 0 };

  const { data: expired, error: expiredError } = await admin.from("ai_conversations")
    .select("id,user_id").lte("expires_at", new Date().toISOString()).limit(BATCH_SIZE);
  if (expiredError) return new Response("Could not read expired conversations", { status: 500 });

  for (const conversation of expired || []) {
    const { data: attachments, error: attachmentError } = await admin.from("ai_attachments")
      .select("storage_path").eq("conversation_id", conversation.id).eq("user_id", conversation.user_id);
    if (attachmentError) { report.failures++; continue; }

    const paths = (attachments || []).map((item) => item.storage_path).filter(Boolean);
    let storageFailed = false;
    for (let i = 0; i < paths.length; i += 100) {
      const { error } = await admin.storage.from("ai-inputs").remove(paths.slice(i, i + 100));
      if (error) { storageFailed = true; break; }
    }
    if (storageFailed) { report.failures++; continue; }

    const { error: deleteError } = await admin.from("ai_conversations")
      .delete().eq("id", conversation.id).eq("user_id", conversation.user_id);
    if (deleteError) report.failures++;
    else report.conversationsDeleted++;
  }

  const educationCutoff = new Date(Date.now() - DAY_MS).toISOString();
  const { data: educationRows, error: educationError } = await admin.from("ai_attachments")
    .select("id,user_id,storage_path").eq("purpose", "education_question_generation")
    .lt("created_at", educationCutoff).limit(BATCH_SIZE);
  if (educationError) report.failures++;
  for (const row of educationRows || []) {
    const { error: storageError } = await admin.storage.from("ai-inputs").remove([row.storage_path]);
    if (storageError) { report.failures++; continue; }
    const { error: rowError } = await admin.from("ai_attachments").delete()
      .eq("id", row.id).eq("user_id", row.user_id);
    if (rowError) report.failures++;
    else report.educationImagesDeleted++;
  }

  // Clean incomplete uploads older than 24 hours that never received an attachment row.
  const orphanCutoff = Date.now() - DAY_MS;
  const { data: folders, error: folderError } = await admin.storage.from("ai-inputs").list("", { limit: 1000 });
  if (folderError) report.failures++;
  for (const folder of folders || []) {
    if (folder.id !== null) continue;
    let offset = 0;
    while (true) {
      const { data: objects, error: listError } = await admin.storage.from("ai-inputs")
        .list(folder.name, { limit: 1000, offset, sortBy: { column: "created_at", order: "asc" } });
      if (listError) { report.failures++; break; }
      if (!objects?.length) break;
      const stale = objects.filter((object) => object.id !== null && object.created_at &&
        new Date(object.created_at).getTime() < orphanCutoff);
      for (const object of stale) {
        const path = folder.name + "/" + object.name;
        const { data: linked, error: linkedError } = await admin.from("ai_attachments")
          .select("id").eq("storage_path", path).maybeSingle();
        if (linkedError) { report.failures++; continue; }
        if (linked) continue;
        const { error: removeError } = await admin.storage.from("ai-inputs").remove([path]);
        if (removeError) report.failures++;
        else report.orphanImagesDeleted++;
      }
      if (objects.length < 1000) break;
      offset += objects.length;
    }
  }

  return new Response(JSON.stringify(report), {
    status: 200,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
  });
});
