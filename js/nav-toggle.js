/* ----------------------------------------------------------------
   Nav Toggle
   ----------------------------------------------------------------
   Toggle Switch (Osmo Supply), fitted to the top navbar.

   The pill behind the current tab slides to the tab you click.
   The tabs are links, so the next page opens as the pill lands;
   links within the same page (Work on the home page) go straight
   away, and the tab for the page you're on scrolls back to the top.
   On the home page the pill also follows the scroll: it moves to
   Work once the work section comes into view. With reduced motion, or on phones where the tabs are a
   menu, the links work as normal.

   Related files:
     • CSS: styles/nav-toggle.css
---------------------------------------------------------------- */

function initToggleSwitches() {
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const landing = 420; // The pill is nearly there by now (ms)

  document.querySelectorAll("[data-toggle-init]").forEach((toggle) => {
    const buttons = [...toggle.querySelectorAll("[data-toggle-btn]")];
    const pill = toggle.querySelector(".nav-toggle-bg");
    if (buttons.length < 2 || !pill) return;

    toggle.style.setProperty("--toggle-count", buttons.length);

    // The current page's tab, or none on pages outside the navbar
    const startIndex = buttons.findIndex((btn) => btn.hasAttribute("data-toggle-active"));
    let activeIndex = startIndex;

    function setActive(index) {
      activeIndex = index;
      toggle.toggleAttribute("data-toggle-empty", index < 0);
      if (index >= 0) toggle.style.setProperty("--toggle-active", index);
      buttons.forEach((btn, i) => btn.toggleAttribute("data-toggle-active", i === index));
    }

    function onClick(event) {
      const index = buttons.indexOf(event.currentTarget);
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

      // A tab for the page you're already on (Home, after jumping down to Work)
      // just glides back to the top, instead of loading the page and its intro again
      const target = new URL(event.currentTarget.href);
      if (target.pathname === window.location.pathname && !target.hash) {
        event.preventDefault();
        setActive(index);
        history.replaceState(null, "", target.pathname);
        window.scrollTo({ top: 0, behavior: reduceMotion.matches ? "auto" : "smooth" });
        return;
      }

      if (index === activeIndex) return;

      // From nowhere (the 404), the pill appears under the tab instead of sliding in
      if (activeIndex < 0) {
        pill.style.transition = "none";
        toggle.style.setProperty("--toggle-active", index);
        pill.getBoundingClientRect();
        pill.style.transition = "";
      }
      setActive(index);

      const link = event.currentTarget;
      const url = new URL(link.href);
      const samePage = url.pathname === window.location.pathname && url.hash;
      if (samePage || reduceMotion.matches || getComputedStyle(pill).display === "none") return;

      event.preventDefault();
      setTimeout(() => {
        window.location.href = link.href;
      }, landing);
    }

    buttons.forEach((btn) => btn.addEventListener("click", onClick));

    // Arriving at a section of this page (About → Work lands on /#work)
    // starts on that section's tab
    const arrivedAt = buttons.findIndex((btn) => {
      const url = new URL(btn.href);
      return url.pathname === window.location.pathname && url.hash && url.hash === window.location.hash;
    });

    // Place the pill without sliding it there
    pill.style.transition = "none";
    setActive(arrivedAt >= 0 ? arrivedAt : startIndex);
    pill.getBoundingClientRect();
    pill.style.transition = "";

    // A tab for a section on this page (Work on the home page) lights up
    // once that section scrolls into view, and hands back as it leaves
    const sections = buttons
      .map((btn, index) => {
        const url = new URL(btn.href);
        const section = url.pathname === window.location.pathname && url.hash && document.querySelector(url.hash);
        return section ? { index, section } : null;
      })
      .filter(Boolean);

    if (sections.length && startIndex >= 0) {
      let ticking = false;
      // Arriving at a section, the page glides down to it: the pill stays on
      // that tab until the glide is over
      let settled = arrivedAt < 0;
      const settle = () => {
        if (settled) return;
        settled = true;
        follow();
      };
      if (!settled) {
        window.addEventListener("scrollend", settle, { once: true });
        setTimeout(settle, 1500);
      }
      const follow = () => {
        ticking = false;
        if (!settled) return;
        let index = startIndex;
        sections.forEach((item) => {
          if (item.section.getBoundingClientRect().top <= window.innerHeight * 0.4) index = item.index;
        });
        if (index !== activeIndex) setActive(index);
      };
      window.addEventListener(
        "scroll",
        () => {
          if (!ticking) {
            ticking = true;
            requestAnimationFrame(follow);
          }
        },
        { passive: true }
      );
      // Once the browser has jumped to the section (and again after load)
      if (arrivedAt < 0) follow();
      window.addEventListener("load", follow);
    }

    // Coming back with the Back button puts the pill on this page's tab again
    window.addEventListener("pageshow", (event) => {
      if (event.persisted) setActive(startIndex);
    });
  });
}

document.addEventListener("DOMContentLoaded", () => {
  initToggleSwitches();
});
