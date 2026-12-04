/* ----------------------------------------------------------------
   Sticky Nav
   ----------------------------------------------------------------
   The navbar is pinned to the top of every page. Once the page has
   scrolled a little, this adds .is-scrolled so the logo and tabs
   get a dark glass backing and stay readable over light sections.
   It also keeps the logo bounce smooth while it is held down.

   Related files:
     • CSS: styles/style.css (Work Page Header)
---------------------------------------------------------------- */

const header = document.querySelector(".hero-header");

if (header) {
  const update = () => {
    header.classList.toggle("is-scrolled", window.scrollY > 16);
  };

  update();
  window.addEventListener("scroll", update, { passive: true });
}

const logo = document.querySelector(".hero-header .nav-branding-logo a");

if (logo) {
  // Holding the logo keeps it bouncing (see style.css), so stop the browser
  // from dragging the image or opening a long-press menu part way through
  logo.draggable = false;
  logo.querySelector("img").draggable = false;
  logo.addEventListener("touchstart", () => {}, { passive: true });
  logo.addEventListener("contextmenu", (event) => {
    if (event.pointerType === "touch") event.preventDefault();
  });
}
