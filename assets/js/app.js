(() => {
  const toast = document.getElementById("toast");
  let toastTimer;

  function notify(message) {
    toast.textContent = message;
    toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("show"), 2600);
  }

  const actionMessages = {
    tools: "Open the NEXTGEN Tools workspace.",
    resources: "Explore the NEXTGEN Education workspace.",
    account: "Account preview is available from the dashboard module links.",
    vision: "AI Vision will be available after an AI provider is securely configured.",
    research: "Research tools are planned for the NEXTGEN AI workspace.",
    tasks: "Tasks and productivity tools are planned for a future update.",
    notes: "Your notes workspace will be added in a later phase.",
    files: "Cloud file storage is not connected in this frontend preview.",
    upgrade: "Payment and plan screens are frontend previews only until backend integration."
  };

  document.querySelectorAll("[data-action]").forEach((button) => {
    button.addEventListener("click", () => {
      const action = button.dataset.action;
      if (action === "chat") {
        window.location.href = "ai/chat.html";
      } else if (action === "tools") { window.location.href = "tools/"; } else if (action === "account") { window.location.href = "account/"; } else if (action === "resources") { window.location.href = "education/"; } else { notify(actionMessages[action] || "This feature is a frontend preview."); }
    });
  });

  document.getElementById("menuToggle").addEventListener("click", () => {
    const sidebar = document.getElementById("sidebar");
    const isOpen = sidebar.classList.toggle("open");
    document.getElementById("menuToggle").setAttribute("aria-expanded", String(isOpen));
  });

  document.querySelectorAll(".nav-link").forEach((link) => {
    link.addEventListener("click", () => {
      document.querySelectorAll(".nav-link").forEach((item) => item.classList.remove("active"));
      link.classList.add("active");
      document.getElementById("sidebar").classList.remove("open");
      if (link.getAttribute("href") && link.getAttribute("href").startsWith("#") && link.getAttribute("href") !== "#dashboard" && link.getAttribute("href") !== "#ai") notify(link.textContent.trim() + " is not a separate page yet.");
    });
  });

  document.getElementById("notificationButton").addEventListener("click", () => { window.location.href = "account/notifications.html"; });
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
  });
})();