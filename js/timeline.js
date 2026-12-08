/* ----------------------------------------------------------------
   Timeline
   ----------------------------------------------------------------
   Timeline block (React Bits Pro), ported to plain JS so it works
   without React.

   Draws the line between the steps as the page scrolls, and fills
   each numbered dot once the line reaches it. On wide screens the
   line runs across all the steps together; on phones and tablets
   each step draws its own piece down to the next.

   Without JS, or with reduced motion, the line shows in full.

   To use: add the class "timeline" to a container of
   .section-item steps, each with a .breadcrumb-number dot.

   Related files:
     • CSS: styles/timeline.css
---------------------------------------------------------------- */

(() => {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const wide = window.matchMedia("(min-width: 992px)");
  const clamp = (value) => Math.min(1, Math.max(0, value));

  document.querySelectorAll(".timeline").forEach((timeline) => {
    const steps = [...timeline.querySelectorAll(":scope > .section-item")];
    const dots = steps.map((step) => step.querySelector(".breadcrumb-number"));
    let queued = false;

    const update = () => {
      queued = false;
      const height = window.innerHeight;

      if (wide.matches) {
        // One line across: starts as the steps come up the screen
        const box = timeline.getBoundingClientRect();
        const progress = clamp((height * 0.85 - box.top) / (height * 0.5)) * steps.length;
        steps.forEach((step, i) => {
          step.style.setProperty("--draw", clamp(progress - i).toFixed(3));
          dots[i].classList.toggle("is-reached", progress > i);
        });
        return;
      }

      // Down the side: each piece fills as its dot passes 60% of the screen
      const line = height * 0.6;
      steps.forEach((step, i) => {
        const dot = dots[i].getBoundingClientRect();
        const centre = dot.top + dot.height / 2;
        const length = step.offsetHeight + 32;
        step.style.setProperty("--draw", clamp((line - centre) / length).toFixed(3));
        dots[i].classList.toggle("is-reached", centre < line);
      });
    };

    const queue = () => {
      if (queued) return;
      queued = true;
      requestAnimationFrame(update);
    };

    timeline.classList.add("is-drawing");
    update();

    // Only listen to scrolling while the steps are near the screen
    new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          window.addEventListener("scroll", queue, { passive: true });
          window.addEventListener("resize", queue);
          queue();
        } else {
          window.removeEventListener("scroll", queue);
          window.removeEventListener("resize", queue);
        }
      },
      { rootMargin: "200px 0px" },
    ).observe(timeline);
  });
})();
