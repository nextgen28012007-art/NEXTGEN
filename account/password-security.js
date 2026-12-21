/* Free compromised-password screening for NEXTGEN.
 * Uses HIBP Pwned Passwords range API with k-anonymity:
 * only the first 5 SHA-1 characters leave this browser.
 */
export async function checkCompromisedPassword(password) {
  if (typeof password !== "string" || password.length < 8) {
    throw new Error("Use a password with at least 8 characters.");
  }
  if (!globalThis.crypto?.subtle) {
    throw new Error("Secure password checking is unavailable in this browser. Use an updated browser over HTTPS.");
  }

  const bytes = new TextEncoder().encode(password);
  const digest = await crypto.subtle.digest("SHA-1", bytes);
  const hash = Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, "0")).join("").toUpperCase();
  const prefix = hash.slice(0, 5);
  const suffix = hash.slice(5);

  let response;
  try {
    response = await fetch("https://api.pwnedpasswords.com/range/" + prefix, {
      method: "GET",
      headers: { "Add-Padding": "true" },
      cache: "no-store",
      credentials: "omit",
      referrerPolicy: "no-referrer"
    });
  } catch {
    throw new Error("Password safety check is temporarily unavailable. Please try again.");
  }
  if (!response.ok) {
    throw new Error("Password safety check could not be completed. Please try again.");
  }

  const body = await response.text();
  const match = body.split(/\r?\n/).find(line => line.slice(0, 35).toUpperCase() === suffix);
  const count = match ? Number(match.slice(36).trim()) : 0;
  if (match && count > 0) {
    throw new Error("This password has appeared in known data breaches. Choose a different password.");
  }
  return true;
}
