/* ----------------------------------------------------------------
   Page Scroll
   ----------------------------------------------------------------
   Each [data-page-scroll] window holds a whole web page as one tall
   image. As you scroll past it, the page scrolls inside the window
   from its top to its bottom. On desktop, where the screens hold
   still beside their captions (sticky-screens.js), the page follows
   its caption's row instead, and each row is made long enough that
   the page inside never runs much faster than your own scrolling.
   Only runs while a window is near the screen, and not at all with
   reduced motion.

   Related files:
     • CSS: styles/page-scroll.css
---------------------------------------------------------------- */

(() => {
  const windows = [...document.querySelectorAll("[data-page-scroll]")];
  if (!windows.length) return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const desktop = window.matchMedia("(min-width: 992px)");
  const clamp = (v) => Math.min(1, Math.max(0, v));

  // On desktop the rows are laid out by sticky-screens and have no box of
  // their own, so the page follows its caption: it runs from the moment the
  // caption reaches the hold line until the next caption takes over
  const items = windows.map((box) => {
    const figure = box.closest("figure") || box;
    const list = box.closest(".sticky-screens");
    const captions = list ? [...list.querySelectorAll("figcaption")] : [];
    const caption = figure.querySelector("figcaption");
    const next = captions[captions.indexOf(caption) + 1] || null;
    return { box, img: box.querySelector("img"), figure, caption, next, list };
  });

  const holdLine = (item) => {
    const text = item.caption && item.caption.querySelector(".sticky-screens-text");
    return text ? parseFloat(getComputedStyle(text).top) || 0 : window.innerHeight * 0.4;
  };

  let near = new Set();
  let ticking = false;

  function update() {
    ticking = false;
    const vh = window.innerHeight;
    // Read every size first, then move everything, so the page lays out once
    const moves = [...near].map((item) => {
      let progress;
      if (desktop.matches && item.caption && item.list) {
        const top = item.caption.getBoundingClientRect().top;
        progress = clamp((item.hold - top - item.lead) / Math.max(1, item.length));
      } else {
        const r = item.figure.getBoundingClientRect();
        progress = clamp((vh - r.top) / (vh + r.height));
      }
      const travel = Math.max(0, item.img.offsetHeight - item.box.offsetHeight);
      return [item, -progress * travel];
    });
    moves.forEach(([item, y]) => item.box.style.setProperty("--page-y", `${y.toFixed(1)}px`));
  }

  function request() {
    if (!ticking && near.size) {
      ticking = true;
      requestAnimationFrame(update);
    }
  }

  const watch = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        const item = items.find((i) => i.box === entry.target);
        if (!item) return;
        if (entry.isIntersecting) near.add(item);
        else near.delete(item);
      });
      request();
    },
    { rootMargin: "50% 0px" }
  );
  // How far the page inside moves for each pixel you scroll
  const speed = 1.25;

  // On desktop each caption's row gets as much scroll as its page needs,
  // plus a short stretch first where the new page holds at its top, so
  // the top of each page is seen before it starts to move. The last row
  // keeps the extra room sticky-screens gives it to hold at the end
  const measure = () =>
    items.forEach((item) => {
      item.hold = holdLine(item);
      if (!item.caption || !item.list) return;
      if (!desktop.matches) {
        item.caption.style.minHeight = "";
        return;
      }
      const travel = Math.max(0, item.img.offsetHeight - item.box.offsetHeight);
      item.lead = window.innerHeight * 0.45;
      item.length = Math.max(window.innerHeight * 0.7, travel / speed);
      item.caption.style.minHeight = `${item.lead + item.length + (item.next ? 0 : window.innerHeight * 0.85)}px`;
    });
  measure();
  window.addEventListener("resize", measure);
  desktop.addEventListener("change", measure);

  items.forEach((item) => {
    watch.observe(item.box);
    item.img.addEventListener("load", () => {
      measure();
      request();
    });
  });

  window.addEventListener("scroll", request, { passive: true });
  window.addEventListener("resize", request);
})();
