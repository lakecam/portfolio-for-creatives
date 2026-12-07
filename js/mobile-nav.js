// Bold Full Screen Navigation (adapted from Osmo Supply)
// On phones the hamburger opens a full-screen glass menu. While it's open the
// page behind can't scroll or take focus, and Escape or a tap on a link closes it.

function initMobileNav() {
  const navStatusEl = document.querySelector("[data-navigation-status]");
  const toggleBtn = document.querySelector('[data-navigation-toggle="toggle"]');
  if (!navStatusEl || !toggleBtn) return;

  const behind = document.querySelectorAll("body > :not(.hero-header):not(script)");

  function setOpen(open) {
    navStatusEl.setAttribute("data-navigation-status", open ? "active" : "not-active");
    toggleBtn.setAttribute("aria-expanded", open);
    document.documentElement.style.overflow = open ? "hidden" : "";
    behind.forEach((el) => (el.inert = open));
  }

  toggleBtn.addEventListener("click", () => {
    setOpen(navStatusEl.getAttribute("data-navigation-status") === "not-active");
  });

  // A tap on a link closes it, including an in-page #work jump
  navStatusEl.querySelectorAll(".nav-branding-group a").forEach((link) => {
    link.addEventListener("click", () => setOpen(false));
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && navStatusEl.getAttribute("data-navigation-status") === "active") {
      setOpen(false);
      toggleBtn.focus();
    }
  });

  // Turning the phone past the breakpoint while open shouldn't leave it stuck
  window.matchMedia("(max-width: 37.5rem)").addEventListener("change", (event) => {
    if (!event.matches) setOpen(false);
  });
}

document.addEventListener("DOMContentLoaded", initMobileNav);
