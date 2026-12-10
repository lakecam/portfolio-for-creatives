/* ----------------------------------------------------------------
   Sticky Screens
   ----------------------------------------------------------------
   Marks the caption nearest the middle of the window, and its
   screen, as current; screens before it are marked as past. Each
   caption also gets --fill, how far the middle of the window has
   got through it (0 to 1), for the line beside the captions. The CSS only does anything with that on
   desktop, so phones and tablets keep the plain cards.

   Related files:
     • CSS: styles/sticky-screens.css
---------------------------------------------------------------- */

(() => {
  document.querySelectorAll(".sticky-screens").forEach((list) => {
    const captions = [...list.querySelectorAll("figcaption")];
    const screens = [...list.querySelectorAll(".monty-screen-frame")];
    if (!captions.length || captions.length !== screens.length) return;

    const show = (index) => {
      captions.forEach((caption, i) => caption.classList.toggle("is-current", i === index));
      screens.forEach((screen, i) => {
        screen.classList.toggle("is-current", i === index);
        screen.classList.toggle("is-past", i < index);
      });
    };

    // Later screens stack on top of earlier ones
    screens.forEach((screen, i) => (screen.style.zIndex = i + 1));

    // The caption closest to the middle of the window is the current one
    let ticking = false;
    const pick = () => {
      ticking = false;
      const middle = window.innerHeight / 2;
      let best = 0;
      let bestGap = Infinity;
      captions.forEach((caption, i) => {
        const box = caption.getBoundingClientRect();
        const fill = Math.min(1, Math.max(0, (middle - box.top) / box.height));
        caption.style.setProperty("--fill", fill.toFixed(3));
        caption.classList.toggle("is-reached", fill > 0 || i === 0);
        const gap = Math.abs(box.top + box.height / 2 - middle);
        if (gap < bestGap) {
          bestGap = gap;
          best = i;
        }
      });
      show(best);
    };
    window.addEventListener(
      "scroll",
      () => {
        if (!ticking) {
          ticking = true;
          requestAnimationFrame(pick);
        }
      },
      { passive: true }
    );
    pick();
  });
})();
