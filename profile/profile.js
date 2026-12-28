import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.1/+esm";
const cfg = window.NEXTGEN_SUPABASE_CONFIG || {};
const root = document.getElementById("profileEditor");
const statusEl = document.getElementById("profileStatus");
const form = document.getElementById("profileForm");
form.hidden = true;
const emailEl = document.getElementById("profileEmail");
const nextgenIdEl = document.getElementById("profileNextgenId");
const nameEl = document.getElementById("profileDisplayName");
const usernameEl = document.getElementById("profileUsername");
const bioEl = document.getElementById("profileBio");
const languageEl = document.getElementById("profileLanguage");
const saveButton = document.getElementById("saveProfile");
const setStatus = (message, error = false) => {
  statusEl.textContent = message;
  statusEl.dataset.state = error ? "error" : "success";
};
const client = cfg.url && cfg.publishableKey ? createClient(cfg.url, cfg.publishableKey) : null;

async function initProfile() {
  if (!client) {
    setStatus("Account configuration is unavailable. Please contact NEXTGEN Support.", true);
    form.hidden = true;
    return;
  }
  const { data: authData, error: authError } = await client.auth.getUser();
  const user = authData?.user;
  if (authError || !user) {
    root.innerHTML = '<h2>Sign in required</h2><p>Sign in to view and edit your own profile.</p><a href="../account/auth.html">Go to sign in</a>';
    form.hidden = true;
    setStatus("You are not signed in.", true);
    return;
  }
  emailEl.textContent = user.email || "Email not available";
  let profile = null;
  const { data: loadedProfile, error } = await client.from("user_profiles")
    .select("id,nextgen_id,username,display_name,bio,preferred_language,avatar_path")
    .eq("id", user.id)
    .maybeSingle();
  if (error) {
    setStatus("Profile could not be loaded: " + error.message, true);
    return;
  }
  profile = loadedProfile;
  if (nextgenIdEl) nextgenIdEl.textContent = profile?.nextgen_id ? "NEXTGEN ID: " + profile.nextgen_id : "NEXTGEN ID will be assigned after database setup";
  nameEl.value = profile?.display_name || user.user_metadata?.display_name || "";
  usernameEl.value = profile?.username || "";
  bioEl.value = profile?.bio || "";
  languageEl.value = profile?.preferred_language || "bn";
  document.getElementById("profileInitial").textContent = (nameEl.value || user.email || "N").trim().slice(0,1).toUpperCase();
  setStatus("Your private account profile is loaded. Only your own profile can be edited here.");
  form.hidden = false;
  form.addEventListener("submit", async event => {
    event.preventDefault();
    const display_name = nameEl.value.trim();
    const username = usernameEl.value.trim();
    const bio = bioEl.value.trim();
    const preferred_language = languageEl.value;
    if (!display_name || display_name.length > 60) {
      setStatus("Display name must contain 1–60 characters.", true);
      nameEl.focus();
      return;
    }
    if (username && !/^[A-Za-z0-9_]{3,30}$/.test(username)) {
      setStatus("Username must be 3–30 characters using letters, numbers or underscore.", true);
      usernameEl.focus();
      return;
    }
    if (bio.length > 280) {
      setStatus("Bio must be 280 characters or fewer.", true);
      bioEl.focus();
      return;
    }
    saveButton.disabled = true;
    saveButton.textContent = "Saving…";
    const values = { username: username || null, display_name, bio: bio || null, preferred_language, updated_at: new Date().toISOString() };
    const write = profile
      ? await client.from("user_profiles").update(values).eq("id", user.id).select("id").single()
      : await client.from("user_profiles").insert({ id: user.id, ...values }).select("id").single();
    saveButton.disabled = false;
    saveButton.textContent = "Save profile";
    if (write.error) {
      setStatus("Profile was not saved: " + write.error.message, true);
      return;
    }
    profile = write.data;
    document.getElementById("profileInitial").textContent = display_name.slice(0,1).toUpperCase();
    setStatus("Profile saved successfully.");
  });
}
initProfile().catch(error => {
  console.error("NEXTGEN profile error", error);
  setStatus("Could not load your profile. Please try again later.", true);
});
