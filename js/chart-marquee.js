/**
 * Chart Marquee
 *
 * Rows of chart images that drift sideways on a loop, every other row
 * the opposite way. Each row is copied once so the loop has no seam.
 *
 * To customize:
 * 1. Put the images in ".chart-marquee-track" rows inside an element
 *    with the attribute "data-chart-marquee".
 * 2. Change the speed below and the image height in chart-marquee.css.
 *
 * Rows only move while on screen and pause under the pointer, or
 * after a tap or Enter until the next one.
 * Visitors who prefer reduced motion see the rows standing still.
 */

const chartMarqueeSpeed = 39; // Pixels per second, the same for every row

document.querySelectorAll("[data-chart-marquee]").forEach((marquee) => {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const tracks = marquee.querySelectorAll(".chart-marquee-track");

  // A second copy follows the first, so sliding by half lands where it began
  tracks.forEach((track) => {
    [...track.children].forEach((image) => {
      const copy = image.cloneNode(true);
      copy.alt = "";
      copy.setAttribute("aria-hidden", "true");
      track.appendChild(copy);
    });
  });

  // Longer rows get more time so they all move at the same speed,
  // and each starts at a different point so the rows don't line up
  const setTimings = () => {
    tracks.forEach((track, index) => {
      const duration = track.scrollWidth / 2 / chartMarqueeSpeed;
      track.style.setProperty("--chart-marquee-duration", `${duration}s`);
      track.style.animationDelay = `${-duration * ((index * 0.37) % 1)}s`;
    });
  };

  setTimings();
  window.addEventListener("resize", setTimings);
  marquee.classList.add("is-ready");

  // Saves work while the rows are scrolled out of view
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      marquee.classList.toggle("is-running", entry.isIntersecting);
    });
  });
  observer.observe(marquee);

  // Hover isn't there on touch or keyboard, so a tap or Enter holds the
  // rows still and another lets them go
  marquee.tabIndex = 0;
  marquee.setAttribute("aria-label", "Chart templates, moving. Press Enter to pause");
  const toggle = () => marquee.classList.toggle("is-held");
  marquee.addEventListener("click", toggle);
  marquee.addEventListener("keydown", (event) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      toggle();
    }
  });
});
