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
  expect(js).toContain('from("user_profiles").select("id,nextgen_id,username,display_name,bio,preferred_language,avatar_path,cover_path,hometown,current_city,country,languages,education,institution,profession,workplace,hobbies,favorite_music,favorite_books,favorite_movies,favorite_activities,interest_categories,personal_quote")');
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

test("Profile places Bio below the identity header and exposes Personal Background and Interests & Lifestyle", async ({ page }) => {
 const response=await page.request.get("/profile/");expect(response.ok()).toBeTruthy();const html=await response.text();
 expect(html).toContain('id="profileBioDisplay"');expect(html).toContain('href="../account/personal-details.html"');
 expect(html).toContain('id="personalBackgroundSection"');expect(html).toContain('id="interestsLifestyleSection"');
 const migration=await page.request.get("/supabase/migrations/20261228210000_profile_personal_details.sql");expect(migration.ok()).toBeTruthy();
 const sql=await migration.text();for(const column of ["hometown","current_city","languages","education","institution","profession","workplace","hobbies","favorite_music","favorite_books","favorite_movies","favorite_activities","interest_categories","personal_quote"])expect(sql).toContain("add column if not exists "+column);
 const pageResponse=await page.request.get("/account/personal-details.html");expect(pageResponse.ok()).toBeTruthy();const details=await pageResponse.text();
 expect(details).toContain("Personal Background");expect(details).toContain("Interests &amp; Lifestyle");expect(details).toContain('href="name-change.html"');
});
