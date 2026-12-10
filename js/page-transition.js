/* ----------------------------------------------------------------
   Page Transition
   ----------------------------------------------------------------
   Double Wipe Page Transition (Osmo Supply), fitted to this site.

   The original swaps pages without reloading; here each case study
   is its own page, so the wipe happens in two halves. Clicking an
   arrow in the project switcher sends two panels across the page,
   the way the arrow points: from the right for the next project,
   from the left for the previous one. Once they cover it, the next
   page loads already covered, and the second panel carries on
   across to show it. With reduced motion the links just go
   straight to the page.

   In browsers that can animate between pages (view transitions),
   the arrows do Side by Side Page Transition (Osmo Supply) instead:
   the page sinks back and slides away while the next project slides
   in beside it, with the navbar and switcher staying where they are.
   The motion is in page-transition.css; this only marks the way.

   Related files:
     • CSS: styles/page-transition.css
---------------------------------------------------------------- */

(() => {
  if (!window.gsap) return;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const root = document.documentElement;

  // The first panel takes the colour of the project it's heading to
  const colours = {
    spriig: "#fd6b00",
    poba: "#0a60b8",
    lumat: "#7ccf00",
    monty: "#f5f100",
    capstone: "#fb64b6",
  };

  const wrap = document.createElement("div");
  wrap.className = "page-transition";
  wrap.setAttribute("aria-hidden", "true");
  wrap.innerHTML = '<div class="page-transition-panel"></div><div class="page-transition-panel"></div>';
  const [panel1, panel2] = wrap.children;
  document.body.appendChild(wrap);

  // Arriving: the second panel carries on across, the same way it came
  if (root.classList.contains("is-arriving")) {
    const direction = sessionStorage.getItem("page-transition") || "next";
    sessionStorage.removeItem("page-transition");
    const way = direction === "prev" ? 1 : -1;
    wrap.dataset.direction = direction;
    gsap.set(panel1, { xPercent: way * 200 });
    gsap.set(panel2, { xPercent: way * 100 });
    root.classList.add("is-wiping");
    root.classList.remove("is-arriving");
    gsap.to(panel2, {
      xPercent: way * 200,
      duration: reduced ? 0 : 1.2,
      ease: "power4.out",
      delay: 0.1,
      onComplete: () => root.classList.remove("is-wiping"),
    });
  }

  let leaving = false;

  // Pages can slide side by side where the browser animates between them
  const sideBySide = !reduced && "onpagereveal" in window && CSS.supports("view-transition-name", "none");

  // Only the switcher arrows slide; any other way off the page just goes
  window.addEventListener("pageswap", (event) => {
    if (event.viewTransition && !sessionStorage.getItem("page-slide")) event.viewTransition.skipTransition();
  });

  function leave(href, direction) {
    leaving = true;
    const way = direction === "prev" ? 1 : -1;
    const project = (href.match(/\/work\/([a-z]+)/) || [])[1];
    wrap.dataset.direction = direction;
    root.classList.add("is-wiping");
    panel1.style.backgroundColor = colours[project] || "";

    gsap
      .timeline({
        onComplete: () => {
          sessionStorage.setItem("page-transition", direction);
          window.location.href = href;
        },
      })
      .fromTo(panel1, { xPercent: 0 }, { xPercent: way * 100, duration: 0.6, ease: "power4.in" }, 0)
      .fromTo(panel2, { xPercent: 0 }, { xPercent: way * 100, duration: 0.6, ease: "power4.in" }, "<0.25");
  }

  document.querySelectorAll(".project-switcher-arrow[href]").forEach((link) => {
    link.addEventListener("click", (event) => {
      if (reduced || leaving || event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return;
      if (sideBySide) {
        // The browser does the rest (see page-transition.css)
        const way = link.dataset.preview === "prev" ? "prev" : "next";
        sessionStorage.setItem("page-slide", way);
        root.dataset.slide = way;
        return;
      }
      event.preventDefault();
      // Fetch the next page while the panels come across
      const hint = document.createElement("link");
      hint.rel = "prefetch";
      hint.href = link.href;
      document.head.appendChild(hint);
      leave(link.getAttribute("href"), link.dataset.preview === "prev" ? "prev" : "next");
    });
  });

  // Coming back with the browser's Back button shows the page uncovered
  window.addEventListener("pageshow", (event) => {
    // pageshow also fires when a new page finishes loading, often mid-slide,
    // so the direction is only cleared on a page restored from history
    if (!event.persisted) return;
    delete root.dataset.slide;
    if (leaving) window.location.reload();
  });
})();
