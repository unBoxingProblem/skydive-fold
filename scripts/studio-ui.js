(function () {
  "use strict";

  const SUPPORT_EMAIL = "toofanstudio.support@gmail.com";
  const prefersReducedMotion =
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // -------------------------------------------------------------------------
  // 1. Accessible FX Pause/Play Toggle (WCAG 2.2.2)
  // -------------------------------------------------------------------------
  let fxPaused = prefersReducedMotion;
  const fxBtn = document.getElementById("fx-toggle-btn");
  const rootEl = document.documentElement;

  function applyFxState() {
    rootEl.classList.toggle("fx-paused", fxPaused);
    if (fxBtn) {
      fxBtn.textContent = fxPaused ? "Play 3D FX" : "Pause 3D FX";
    }
    window.dispatchEvent(new CustomEvent("toofan:fx-toggle", { detail: { paused: fxPaused } }));
  }

  if (fxBtn) {
    applyFxState();
    fxBtn.addEventListener("click", function () {
      fxPaused = !fxPaused;
      applyFxState();
    });
  }

  // -------------------------------------------------------------------------
  // 2. Interactive 3D Perspective Card Tilt (Compositor Transform + CSS Props)
  // -------------------------------------------------------------------------
  const canHoverTilt =
    typeof window.matchMedia === "function" &&
    window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  if (canHoverTilt) {
    const tiltCards = document.querySelectorAll("[data-tilt-card]");
    tiltCards.forEach(function (card) {
      card.addEventListener("pointermove", function (event) {
        if (fxPaused) return;
        const rect = card.getBoundingClientRect();
        if (rect.width <= 0 || rect.height <= 0) return;
        const nx = (event.clientX - rect.left) / rect.width;
        const ny = (event.clientY - rect.top) / rect.height;
        const ry = ((nx - 0.5) * 14).toFixed(2);
        const rx = ((0.5 - ny) * 12).toFixed(2);
        card.style.setProperty("--rx", rx + "deg");
        card.style.setProperty("--ry", ry + "deg");
        card.style.setProperty("--mx", (nx * 100).toFixed(1) + "%");
        card.style.setProperty("--my", (ny * 100).toFixed(1) + "%");
      });

      card.addEventListener("pointerleave", function () {
        card.style.setProperty("--rx", "0deg");
        card.style.setProperty("--ry", "0deg");
        card.style.setProperty("--mx", "50%");
        card.style.setProperty("--my", "50%");
      });
    });
  }

  // -------------------------------------------------------------------------
  // 3. Interactive Glider Hangar Switcher (Zero innerHTML; pure safe DOM)
  // -------------------------------------------------------------------------
  const PLANES = {
    paper: {
      name: "Paper Glider",
      badge: "STARTER • FREE",
      perk: "Classic & nimble origami aerodynamics balanced for every world.",
      sprite: "assets/sprites/plane_paper.svg",
      alt: "Crisp folded white Paper Glider sprite",
      climb: 72,
      stealth: 75,
      greed: 55,
      accent: "#38BDF8",
    },
    red: {
      name: "Red Stunt Jet",
      badge: "AGILITY • 8,000 COINS",
      perk: "+25% Climb Speed to clear high classroom chalk barrages and tall gates.",
      sprite: "assets/sprites/plane_red.svg",
      alt: "Crimson Red Stunt Jet origami sprite",
      climb: 96,
      stealth: 75,
      greed: 60,
      accent: "#F97316",
    },
    stealth: {
      name: "Stealth Wing",
      badge: "EVASION • 18,000 COINS",
      perk: "Smaller 0.72x hitbox slips cleanly past desert stones and tight fans.",
      sprite: "assets/sprites/plane_stealth.svg",
      alt: "Dark obsidian Stealth Wing origami sprite",
      climb: 84,
      stealth: 98,
      greed: 62,
      accent: "#A855F7",
    },
    gold: {
      name: "Golden Baron",
      badge: "WEALTH • 35,000 COINS",
      perk: "+20% Base Coin Value — stacks with map multipliers for fast unlocks.",
      sprite: "assets/sprites/plane_gold.svg",
      alt: "Metallic Golden Baron paper plane sprite",
      climb: 78,
      stealth: 75,
      greed: 96,
      accent: "#FBBF24",
    },
    cyber: {
      name: "Cyber Glider",
      badge: "FLAGSHIP • 60,000 COINS",
      perk: "Starts every flight with an active Shield plus +10% Coins and agile climb.",
      sprite: "assets/sprites/plane_cyber.svg",
      alt: "Neon electric Cyber Glider paper plane sprite",
      climb: 90,
      stealth: 86,
      greed: 88,
      accent: "#22D3EE",
    },
  };

  const hangarTabs = document.querySelectorAll("[data-plane-id]");
  const planeImg = document.getElementById("hangar-plane-img");
  const planeName = document.getElementById("hangar-plane-name");
  const planeBadge = document.getElementById("hangar-plane-badge");
  const planePerk = document.getElementById("hangar-plane-perk");
  const statClimb = document.getElementById("stat-climb");
  const statStealth = document.getElementById("stat-stealth");
  const statGreed = document.getElementById("stat-greed");
  const hangarStage = document.getElementById("hangar-stage");

  function selectPlane(planeId) {
    const info = Object.prototype.hasOwnProperty.call(PLANES, planeId) ? PLANES[planeId] : PLANES.paper;
    if (planeImg) {
      planeImg.setAttribute("src", info.sprite);
      planeImg.setAttribute("alt", info.alt);
    }
    if (planeName) planeName.textContent = info.name;
    if (planeBadge) planeBadge.textContent = info.badge;
    if (planePerk) planePerk.textContent = info.perk;
    if (statClimb) statClimb.style.setProperty("--pct", info.climb + "%");
    if (statStealth) statStealth.style.setProperty("--pct", info.stealth + "%");
    if (statGreed) statGreed.style.setProperty("--pct", info.greed + "%");
    if (hangarStage) hangarStage.style.setProperty("--hangar-accent", info.accent);

    hangarTabs.forEach(function (tab) {
      const active = tab.getAttribute("data-plane-id") === planeId;
      tab.setAttribute("aria-pressed", active ? "true" : "false");
      tab.classList.toggle("is-active", active);
    });
  }

  if (hangarTabs.length > 0) {
    hangarTabs.forEach(function (tab) {
      tab.addEventListener("click", function () {
        const id = tab.getAttribute("data-plane-id") || "paper";
        selectPlane(id);
      });
    });
    selectPlane("paper");
  }

  // -------------------------------------------------------------------------
  // 4. Hardened Account Deletion Email Form (Input Sanitization + Honeypot)
  // -------------------------------------------------------------------------
  const form = document.getElementById("delete-request-form");
  if (form) {
    const emailInput = document.getElementById("req-email");
    const usernameInput = document.getElementById("req-username");
    const honeypotInput = document.getElementById("req-company");
    const emailError = document.getElementById("email-error");
    const statusEl = document.getElementById("form-status");
    let emailTouched = false;

    function sanitizeHeaderText(raw, maxLen) {
      return String(raw || "")
        .replace(/[\r\n\0\u0000-\u001F\u007F]+/g, " ")
        .trim()
        .slice(0, maxLen);
    }

    function validateEmail() {
      if (!emailInput || !emailError) return false;
      const val = sanitizeHeaderText(emailInput.value, 254);
      emailInput.value = val;
      if (!val) {
        emailError.textContent = "Please enter the email address linked to your account.";
        emailInput.setAttribute("aria-invalid", "true");
        return false;
      }
      if (!emailInput.checkValidity() || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(val)) {
        emailError.textContent = "Please enter a valid email address (example: name@gmail.com).";
        emailInput.setAttribute("aria-invalid", "true");
        return false;
      }
      emailError.textContent = "";
      emailInput.removeAttribute("aria-invalid");
      return true;
    }

    if (emailInput) {
      emailInput.addEventListener("blur", function () {
        emailTouched = true;
        validateEmail();
      });

      emailInput.addEventListener("input", function () {
        if (emailTouched || emailInput.hasAttribute("aria-invalid")) {
          validateEmail();
        }
      });
    }

    form.addEventListener("submit", function (event) {
      event.preventDefault();
      if (honeypotInput && honeypotInput.value.trim() !== "") {
        return;
      }
      emailTouched = true;
      if (!validateEmail()) {
        if (emailInput) emailInput.focus();
        return;
      }

      const playerEmail = sanitizeHeaderText(emailInput ? emailInput.value : "", 254);
      let playerName = sanitizeHeaderText(usernameInput ? usernameInput.value : "", 16);
      playerName = playerName.replace(/[^A-Za-z0-9_]/g, "") || "Not specified";

      const subject = encodeURIComponent("Delete SkyDive Fold Account Request");
      const body = encodeURIComponent(
        "Hello Toofan Studio,\n\n" +
          "Please permanently delete my SkyDive Fold account and all associated data.\n\n" +
          "Registered Email: " +
          playerEmail +
          "\nIn-game Username: " +
          playerName +
          "\nApp Package: com.toofanstudio.skydivefold\n\n" +
          "I understand this deletion is permanent and cannot be undone."
      );

      if (statusEl) {
        statusEl.textContent =
          "Opening your email client with a pre-filled deletion request to " + SUPPORT_EMAIL + ".";
      }
      window.location.href = "mailto:" + SUPPORT_EMAIL + "?subject=" + subject + "&body=" + body;
    });
  }
})();
