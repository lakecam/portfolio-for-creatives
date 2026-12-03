/**
 * Before and After
 *
 * Moves the handle between two stacked images as the range input changes.
 * Works with a mouse, touch and the arrow keys.
 *
 * To customize:
 * 1. Wrap two same-sized images in an element with the attribute "data-before-after".
 * 2. Change the look in before-after.css.
 */

document.querySelectorAll("[data-before-after]").forEach((compare) => {
  const range = compare.querySelector(".before-after-range");
  if (!range) return;

  const knob = compare.querySelector(".before-after-knob");

  range.addEventListener("input", () => {
    // Stops the hint animation so it can't fight the visitor's drag
    compare.classList.add("is-touched");
    compare.style.setProperty("--before-after-position", `${range.value}%`);

    // Near either end the line reaches the edge, but the knob slides
    // inward so it is never cut off
    if (!knob) return;
    const width = range.offsetWidth;
    const half = knob.offsetWidth / 2 + 8;
    const x = (range.value / 100) * width;
    const shift = Math.max(0, half - x) - Math.max(0, x - (width - half));
    compare.style.setProperty("--before-after-knob-shift", `${shift}px`);
  });
});
