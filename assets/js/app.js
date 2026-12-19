(() => {
  const toast = document.getElementById("toast");
  const modal = document.getElementById("modal");
  const modalTitle = document.getElementById("modalTitle");
  const modalText = document.getElementById("modalText");
  let toastTimer;

  function notify(message) {
    toast.textContent = message;
    toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("show"), 2600);
  }

  function openModal(title, message) {
    modalTitle.textContent = title;
    modalText.textContent = message;
    modal.hidden = false;
  }

  const actionMessages = {
    tools: "NEXTGEN Tools is planned. The tools workspace will be added in a later development phase.",
    resources: "The learning and resource library is part of the NEXTGEN roadmap.",
    account: "Account management will be connected after the authentication backend is ready.",
    vision: "AI Vision will be available after an AI provider is securely configured.",
    research: "Research tools are planned for the NEXTGEN AI workspace.",
    tasks: "Tasks and productivity tools are planned for a future update.",
    notes: "Your notes workspace will be added in a later phase.",
    files: "Cloud file storage is not connected in this frontend preview.",
    upgrade: "Plan and payment options will be added after the payment system is implemented."
  };

  document.querySelectorAll("[data-action]").forEach((button) => {
    button.addEventListener("click", () => {
      const action = button.dataset.action;
      if (action === "chat") {
        openModal("NEXTGEN AI Preview", "The chat interface is ready to be built next. AI replies are not connected yet because the secure backend and API configuration are pending.");
      } else if (action === "demo") {
        openModal("NEXTGEN Platform Preview", "This is an early interactive dashboard design. The module pages, account system and AI services will be developed in separate steps.");
      } else {
        notify(actionMessages[action] || "This feature is planned for a future development phase.");
      }
    });
  });

  document.getElementById("modalClose").addEventListener("click", () => { modal.hidden = true; });
  document.getElementById("modalOkay").addEventListener("click", () => { modal.hidden = true; });
  modal.addEventListener("click", (event) => { if (event.target === modal) modal.hidden = true; });

  document.getElementById("menuToggle").addEventListener("click", () => {
    document.getElementById("sidebar").classList.toggle("open");
  });

  document.querySelectorAll(".nav-link").forEach((link) => {
    link.addEventListener("click", () => {
      document.querySelectorAll(".nav-link").forEach((item) => item.classList.remove("active"));
      link.classList.add("active");
      document.getElementById("sidebar").classList.remove("open");
      if (link.getAttribute("href") !== "#dashboard" && link.getAttribute("href") !== "#ai") {
        notify(link.textContent.trim() + " section is planned; its page will be built in a later phase.");
      }
    });
  });

  document.getElementById("notificationButton").addEventListener("click", () => notify("You're all caught up — no new notifications."));
  document.getElementById("themeButton").addEventListener("click", () => document.body.classList.toggle("light-mode"));
  document.getElementById("languageButton").addEventListener("click", () => notify("বাংলা ভাষার ইন্টারফেস পরবর্তী ধাপে যুক্ত করা হবে।"));

  const search = document.getElementById("globalSearch");
  search.addEventListener("input", () => {
    const term = search.value.trim().toLowerCase();
    let count = 0;
    document.querySelectorAll(".module-card").forEach((card) => {
      const visible = card.textContent.toLowerCase().includes(term);
      card.hidden = Boolean(term) && !visible;
      if (visible) count++;
    });
    if (term && count === 0) notify("No matching module found.");
  });

  document.addEventListener("keydown", (event) => {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
      event.preventDefault();
      search.focus();
    }
    if (event.key === "Escape") modal.hidden = true;
  });
})();