/* ----------------------------------------------------------------
   Sticky Nav
   ----------------------------------------------------------------
   The navbar is pinned to the top of every page. Once the page has
   scrolled a little, this adds .is-scrolled so the logo and tabs
   get a dark glass backing and stay readable over light sections.
   Over dark sections it adds .is-on-dark too, and the backing turns
   lighter and more see-through, since the text is readable anyway.
   It fades out while a laptop screen (laptop-frame.css) passes under.

   Related files:
     • CSS: styles/style.css (Work Page Header)
---------------------------------------------------------------- */

const header = document.querySelector(".hero-header");

if (header) {
  const bar = header.querySelector(".nav-branding") || header;

  // The first solid background under the middle of the bar, and how bright it is
  const isDarkUnder = () => {
    const box = bar.getBoundingClientRect();
    const under = document
      .elementsFromPoint(box.left + box.width / 2, box.top + box.height / 2)
      .find((el) => !header.contains(el));

    for (let el = under; el; el = el.parentElement) {
      const match = getComputedStyle(el).backgroundColor.match(/[\d.]+/g);
      if (!match) continue;
      const [r, g, b, a = 1] = match.map(Number);
      if (a < 0.5) continue;
      return 0.2126 * r + 0.7152 * g + 0.0722 * b < 128;
    }
    return false;
  };

  let ticking = false;
  const update = () => {
    ticking = false;
    const scrolled = window.scrollY > 16;
    header.classList.toggle("is-scrolled", scrolled);
    header.classList.toggle("is-on-dark", scrolled && isDarkUnder());

    // Out of the way while one of the laptop screens passes under it
    const barBox = bar.getBoundingClientRect();
    header.classList.toggle(
      "is-tucked",
      [...document.querySelectorAll(".laptop-base")].some((base) => {
        if (!base.offsetParent) return false;
        const box = base.closest("[data-steps-time]").getBoundingClientRect();
        return box.top < barBox.bottom && box.bottom > barBox.top;
      })
    );
  };

  update();
  window.addEventListener(
    "scroll",
    () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(update);
      }
    },
    { passive: true }
  );
}

// The logo links home; on the home page itself it glides back to the top
// instead of loading the page (and its intro) again
document.querySelectorAll(".nav-branding-logo a[href]").forEach((link) => {
  link.addEventListener("click", (event) => {
    const target = new URL(link.href);
    if (target.pathname !== window.location.pathname || target.hash) return;
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    history.replaceState(null, "", target.pathname);
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: 0, behavior: calm ? "auto" : "smooth" });
  });
});
