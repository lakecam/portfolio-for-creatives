/**
 * Scroll Reveal
 *
 * Reveals elements when they enter the viewport.
 *
 * To customize:
 * 1. Add the class "reveal" to any element you want to animate,
 *    or "reveal-stagger" to a row whose children should come in one by one.
 * 2. Change the transition and transform values in scroll-reveal.css.
 * 3. Adjust rootMargin below to start the animation earlier or later.
 *
 * The animation respects the visitor's reduced-motion preference.
 */

const revealElements = document.querySelectorAll(".reveal, .reveal-stagger");

const observer = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      // Also reveal anything already scrolled past, e.g. after a reload halfway down the page
      if (entry.isIntersecting || entry.boundingClientRect.bottom < 0) {
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      }
    });
  },
  {
    // Starts when the element is a little way into the screen
    rootMargin: "0px 0px -12% 0px",
  },
);

revealElements.forEach((element) => {
  observer.observe(element);
});
