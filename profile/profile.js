import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.1/+esm";
const cfg = window.NEXTGEN_SUPABASE_CONFIG || {};
const root = document.getElementById("profileEditor");
const statusEl = document.getElementById("profileStatus");
const form = document.getElementById("profileForm");
form.hidden = true;
const emailEl = document.getElementById("profileEmail");
const nameEl = document.getElementById("profileDisplayName");
const interestsEl = document.getElementById("profileInterests");
const backgroundEl = document.getElementById("profileBackground");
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
    .select("id,display_name,bio,interests_lifestyle,personal_background,preferred_language,avatar_path")
    .eq("id", user.id)
    .maybeSingle();
  if (error) {
    setStatus("Profile could not be loaded: " + error.message, true);
    return;
  }
  profile = loadedProfile;
  nameEl.value = profile?.display_name || user.user_metadata?.display_name || "";
  interestsEl.value = profile?.interests_lifestyle || "";
  backgroundEl.value = profile?.personal_background || "";
  bioEl.value = profile?.bio || "";
  languageEl.value = profile?.preferred_language || "bn";
  document.getElementById("profileInitial").textContent = (nameEl.value || user.email || "N").trim().slice(0,1).toUpperCase();
  setStatus("Your private account profile is loaded. Only your own profile can be edited here.");
  form.hidden = false;
  form.addEventListener("submit", async event => {
    event.preventDefault();
    const interests_lifestyle = interestsEl.value.trim();
    const personal_background = backgroundEl.value.trim();
    const bio = bioEl.value.trim();
    const preferred_language = languageEl.value;
    if (interests_lifestyle.length > 1000 || personal_background.length > 1000) {
      setStatus("Interests and Personal Background must each be 1,000 characters or fewer.", true);
      return;
    }
    if (bio.length > 280) {
      setStatus("Bio must be 280 characters or fewer.", true);
      bioEl.focus();
      return;
    }
    saveButton.disabled = true;
    saveButton.textContent = "Saving…";
    const values = { interests_lifestyle: interests_lifestyle || null, personal_background: personal_background || null, bio: bio || null, preferred_language, updated_at: new Date().toISOString() };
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
    setStatus("Profile saved successfully.");
  });
}
initProfile().catch(error => {
  console.error("NEXTGEN profile error", error);
  setStatus("Could not load your profile. Please try again later.", true);
});
