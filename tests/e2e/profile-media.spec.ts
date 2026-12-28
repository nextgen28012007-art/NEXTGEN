import { test, expect } from "@playwright/test";

test("Profile exposes separate photo and cover controls without deferred items", async ({ page }) => {
  const response=await page.request.get("/profile/");
  expect(response.ok()).toBeTruthy();
  const html=await response.text();
  for(const id of ["avatarGallery","avatarCamera","coverGallery","coverCamera","saveAvatar","saveCover","removeAvatar","removeCover","avatarCropTools","coverCropTools","profileTabPanel"]) expect(html).toContain('id="'+id+'"');
  for(const tab of ["posts","photos","stories","liked","friends"]) expect(html).toContain('data-profile-tab="'+tab+'"');
  expect(html).not.toContain('data-profile-tab="videos"');
  expect(html).not.toContain("Story Highlights");
  expect(html).not.toContain("Verified Badge");
  const script=await page.request.get("/profile/profile.js");
  expect(script.ok()).toBeTruthy();
  const js=await script.text();
  expect(js).toContain('from("user_profiles").select("id,nextgen_id,username,display_name,bio,preferred_language,avatar_path,cover_path")');
  expect(js).toContain('from(BUCKET).upload(path,blob');
  expect(js).toContain('upsert:false');
  expect(js).toContain('getPublicUrl(path)');
  const migration=await page.request.get("/supabase/migrations/20261228195000_profile_media_storage.sql");
  expect(migration.ok()).toBeTruthy();
  const sql=await migration.text();
  expect(sql).toContain("add column if not exists cover_path");
  expect(sql).toContain("profile-media");
  expect(sql).toContain("(select auth.uid())::text");
});
