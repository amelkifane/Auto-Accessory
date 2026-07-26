// ================= THEME (DARK / LIGHT) =================
// Applique le thème sauvegardé immédiatement (évite le flash au chargement)
(function initTheme() {
  const saved = localStorage.getItem("theme") || "dark";
  document.documentElement.setAttribute("data-theme", saved);
})();

function applyThemeUI(theme) {
  document.querySelectorAll(".theme-toggle-icon").forEach((icon) => {
    icon.classList.remove("fa-sun", "fa-moon");
    icon.classList.add(theme === "light" ? "fa-sun" : "fa-moon");
  });
  document.querySelectorAll(".theme-toggle-label").forEach((label) => {
    label.textContent = theme === "light" ? "Mode sombre" : "Mode clair";
  });
  document.querySelectorAll(".theme-toggle-item").forEach((el) => {
    el.setAttribute("data-title", theme === "light" ? "Mode sombre" : "Mode clair");
  });
}

function toggleTheme() {
  const current = localStorage.getItem("theme") || "dark";
  const next = current === "dark" ? "light" : "dark";
  localStorage.setItem("theme", next);
  document.documentElement.setAttribute("data-theme", next);
  applyThemeUI(next);
}

document.addEventListener("DOMContentLoaded", () => {
  applyThemeUI(localStorage.getItem("theme") || "dark");
});
