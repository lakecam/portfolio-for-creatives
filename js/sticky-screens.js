/* ----------------------------------------------------------------
   Sticky Screens
   ----------------------------------------------------------------
   Marks the caption nearest the middle of the window, and its
   screen, as current. The CSS only does anything with that on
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
      screens.forEach((screen, i) => screen.classList.toggle("is-current", i === index));
    };
    show(0);

    // The caption closest to the middle of the window is the current one
    let ticking = false;
    const pick = () => {
      ticking = false;
      const middle = window.innerHeight / 2;
      let best = 0;
      let bestGap = Infinity;
      captions.forEach((caption, i) => {
        const box = caption.getBoundingClientRect();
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
