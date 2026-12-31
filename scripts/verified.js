(function () {
  "use strict";

  const badgeEl = document.getElementById("verify-badge");
  const titleEl = document.getElementById("main-content");
  const leadEl = document.getElementById("verify-lead");

  const searchParams = new URLSearchParams(window.location.search);
  const hashRaw = window.location.hash.startsWith("#")
    ? window.location.hash.slice(1)
    : window.location.hash;
  const hashParams = new URLSearchParams(hashRaw);

  const errorCode =
    hashParams.get("error") || searchParams.get("error") || "";
  const errorDesc =
    hashParams.get("error_description") ||
    searchParams.get("error_description") ||
    "";

  if (errorCode || errorDesc) {
    if (badgeEl) badgeEl.textContent = "Verification Link Notice";
    if (titleEl) titleEl.textContent = "Link Expired or Already Used";
    if (leadEl) {
      leadEl.textContent =
        "This verification link has expired or was already used. Return to SkyDive Fold and try logging in — if your account is not confirmed yet, sign up again or use Sign in with Google.";
    }
  }

  // Scrub any OAuth/verification tokens or parameters from browser history immediately.
  if (window.location.search || window.location.hash) {
    window.history.replaceState(null, "", window.location.pathname);
  }
})();