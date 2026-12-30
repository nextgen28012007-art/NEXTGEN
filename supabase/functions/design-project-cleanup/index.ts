import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

const json = (status: number, body: Record<string, unknown>) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
  });

function constantTimeEqual(a: string, b: string): boolean {
  const length = Math.max(a.length, b.length);
  let difference = a.length ^ b.length;
  for (let i = 0; i < length; i++) {
    difference |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
  }
  return difference === 0;
}

Deno.serve(async (req: Request) => {
  if (req.method !== "POST") return json(405, { error: "Method not allowed." });

  const expectedSecret = Deno.env.get("DESIGN_CLEANUP_SECRET");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const suppliedSecret = req.headers.get("Authorization")?.replace(/^Bearer\s+/i, "") ?? "";

  if (!expectedSecret || !serviceRoleKey || !supabaseUrl) {
    return json(503, { error: "Cleanup service is not configured." });
  }
  if (!constantTimeEqual(suppliedSecret, expectedSecret)) {
    return json(401, { error: "Unauthorized." });
  }

  const supabase = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const cutoff = new Date().toISOString();
  const { data: projects, error: projectError } = await supabase
    .from("design_projects")
    .select("id")
    .lte("expires_at", cutoff)
    .order("expires_at", { ascending: true })
    .limit(100);

  if (projectError) {
    console.error("Could not load expired Designer projects:", projectError.message);
    return json(500, { error: "Expired projects could not be loaded." });
  }

  let deletedProjects = 0;
  let deletedAssets = 0;
  const failedProjectIds: string[] = [];

  for (const project of projects ?? []) {
    const { data: assets, error: assetError } = await supabase
      .from("design_project_assets")
      .select("object_path")
      .eq("project_id", project.id);

    if (assetError) {
      console.error("Could not load Designer asset paths:", assetError.message);
      failedProjectIds.push(project.id);
      continue;
    }

    const paths = (assets ?? []).map((asset) => asset.object_path).filter(Boolean);
    let removeFailed = false;
    for (let offset = 0; offset < paths.length; offset += 100) {
      const batch = paths.slice(offset, offset + 100);
      const { error: storageError } = await supabase.storage.from("design-temp").remove(batch);
      if (storageError) {
        console.error("Storage API removal failed for a Designer project:", storageError.message);
        removeFailed = true;
        break;
      }
      deletedAssets += batch.length;
    }
    if (removeFailed) {
      failedProjectIds.push(project.id);
      continue;
    }

    const { error: deleteError } = await supabase
      .from("design_projects")
      .delete()
      .eq("id", project.id)
      .lte("expires_at", cutoff);
    if (deleteError) {
      console.error("Could not delete expired Designer project:", deleteError.message);
      failedProjectIds.push(project.id);
      continue;
    }
    deletedProjects += 1;
  }

  return json(failedProjectIds.length ? 207 : 200, {
    cutoff,
    processed: projects?.length ?? 0,
    deleted_projects: deletedProjects,
    removed_storage_objects: deletedAssets,
    failed_project_ids: failedProjectIds,
    has_more: (projects?.length ?? 0) === 100,
  });
});
