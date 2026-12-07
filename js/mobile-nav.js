/* ----------------------------------------------------------------
   Mobile Nav
   ----------------------------------------------------------------
   Past the phone breakpoint the tab bar hides and this button opens
   it as a dropdown instead, so the logo never has to shrink to make
   room. Desktop never shows the button, so this is a no-op there.

   Related files:
     • CSS: styles/mobile-nav.css
---------------------------------------------------------------- */

const hamburger = document.querySelector(".nav-hamburger");
const nav = document.querySelector(".nav-branding");

if (hamburger && nav) {
  const menu = document.getElementById(hamburger.getAttribute("aria-controls"));

  function setOpen(open) {
    nav.classList.toggle("is-menu-open", open);
    hamburger.setAttribute("aria-expanded", open);
  }

  hamburger.addEventListener("click", () => {
    setOpen(!nav.classList.contains("is-menu-open"));
  });

  // A tap on a link in the menu closes it, including an in-page #work jump
  menu?.addEventListener("click", (event) => {
    if (event.target.closest("a")) setOpen(false);
  });

  document.addEventListener("click", (event) => {
    if (!nav.contains(event.target)) setOpen(false);
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && nav.classList.contains("is-menu-open")) {
      setOpen(false);
      hamburger.focus();
    }
  });

  // Rotating past the phone breakpoint while open shouldn't leave it stuck
  const isPhone = window.matchMedia("(max-width: 37.5rem)");
  isPhone.addEventListener("change", (event) => {
    if (!event.matches) setOpen(false);
  });
}
