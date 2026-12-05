/* ----------------------------------------------------------------
   Work Menu
   ----------------------------------------------------------------
   Hovering the Work tab opens a list of the case studies under it.
   Tabbing to Work opens it straight away, Esc closes it. Touch
   screens skip the menu and Work works as a normal link.

   Related files:
     • CSS: styles/work-menu.css
---------------------------------------------------------------- */

const workItem = document.querySelector(".work-menu-item");

if (workItem) {
  const work = workItem.querySelector("a.nav-link-primary");
  const canHover = window.matchMedia("(hover: hover) and (pointer: fine)");
  const openDelay = 60; // Stops it flashing open when the cursor passes over (ms)
  const closeDelay = 160; // Time to move from the tab down to the menu (ms)
  let openTimer;
  let closeTimer;

  function setOpen(open) {
    workItem.classList.toggle("is-open", open);
    work.setAttribute("aria-expanded", open);
  }

  function openSoon(delay) {
    clearTimeout(closeTimer);
    clearTimeout(openTimer);
    openTimer = setTimeout(() => setOpen(true), delay);
  }

  function closeSoon() {
    clearTimeout(openTimer);
    clearTimeout(closeTimer);
    closeTimer = setTimeout(() => setOpen(false), closeDelay);
  }

  work.setAttribute("aria-expanded", "false");

  workItem.addEventListener("pointerenter", () => {
    if (canHover.matches) openSoon(openDelay);
  });

  workItem.addEventListener("pointerleave", () => {
    const focused = document.activeElement;
    if (!workItem.contains(focused) || !focused.matches(":focus-visible")) closeSoon();
  });

  // Keyboard users get it as soon as Work has focus
  let closedWithEsc = false;

  work.addEventListener("focus", () => {
    if (closedWithEsc) {
      closedWithEsc = false;
      return;
    }

    if (work.matches(":focus-visible")) {
      clearTimeout(closeTimer);
      setOpen(true);
    }
  });

  workItem.addEventListener("focusout", (event) => {
    if (!workItem.contains(event.relatedTarget)) closeSoon();
  });

  workItem.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      clearTimeout(closeTimer);
      setOpen(false);

      // Back to Work, without opening the menu again
      if (document.activeElement !== work) {
        closedWithEsc = true;
        work.focus();
      }
    }
  });
}
