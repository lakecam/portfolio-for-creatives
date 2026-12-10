/* ----------------------------------------------------------------
   Cascading Slider
   ----------------------------------------------------------------
   Cascading Slider (Osmo Supply), fitted to this site.

   Every slide is as wide as the one in the middle; a clip-path
   trims the ones either side down to narrow slivers. Moving on
   slides everything along and opens the new middle one out. Fewer
   than 9 slides are copied until there are enough to loop.

   The left and right keys move whichever slider is in the middle
   of the window.

   Related files:
     • CSS: styles/cascading-slider.css
---------------------------------------------------------------- */

function initCascadingSlider() {
  if (!window.gsap) return;

  const duration = 0.65;
  const ease = "power3.inOut";

  // How much of the width the middle slide and its neighbours take
  const breakpoints = [
    { maxWidth: 479, activeWidth: 0.7, siblingWidth: 0.12 }, // Slivers stay at least 44px wide to tap
    { maxWidth: 767, activeWidth: 0.66, siblingWidth: 0.12 },
    { maxWidth: 991, activeWidth: 0.6, siblingWidth: 0.1 },
    { maxWidth: Infinity, activeWidth: 0.6, siblingWidth: 0.13 },
  ];

  document.querySelectorAll("[data-cascading-slider-wrap]").forEach(setupInstance);

  function setupInstance(wrapper) {
    const viewport = wrapper.querySelector("[data-cascading-viewport]");
    const prevButton = wrapper.querySelector("[data-cascading-slider-prev]");
    const nextButton = wrapper.querySelector("[data-cascading-slider-next]");
    const slides = Array.from(viewport.querySelectorAll("[data-cascading-slide]"));
    let totalSlides = slides.length;

    if (totalSlides === 0) return;

    // The pictures wait until the slider is about a screen away, then all
    // load at once, so no slide is blank when it slides into view
    const loadAhead = new IntersectionObserver((entries) => {
      if (!entries[0].isIntersecting) return;
      loadAhead.disconnect();
      viewport.querySelectorAll("img[loading='lazy']").forEach((img) => (img.loading = "eager"));
    }, { rootMargin: "100% 0px" });
    loadAhead.observe(wrapper);

    if (totalSlides < 9) {
      const originalSlides = slides.slice();
      while (slides.length < 9) {
        originalSlides.forEach((original) => {
          const clone = original.cloneNode(true);
          clone.setAttribute("data-clone", "");
          clone.setAttribute("aria-hidden", "true");
          clone.querySelectorAll("[tabindex]").forEach((el) => (el.tabIndex = -1)); // Copies stay out of the tab order
          viewport.appendChild(clone);
          slides.push(clone);
        });
      }
      totalSlides = slides.length;
    }

    let activeIndex = 0;
    let isAnimating = false;
    let slideWidth = 0;
    const slotCenters = {};
    const slotWidths = {};

    function readGap() {
      const raw = getComputedStyle(viewport).getPropertyValue("--gap").trim();
      if (!raw) return 0;
      const temp = document.createElement("div");
      temp.style.width = raw;
      temp.style.position = "absolute";
      temp.style.visibility = "hidden";
      viewport.appendChild(temp);
      const px = temp.offsetWidth;
      viewport.removeChild(temp);
      return px;
    }

    function getSettings() {
      const windowWidth = window.innerWidth;
      return breakpoints.find((b) => windowWidth <= b.maxWidth) || breakpoints[breakpoints.length - 1];
    }

    function getOffset(slideIndex, fromIndex = activeIndex) {
      let distance = slideIndex - fromIndex;
      const half = totalSlides / 2;
      if (distance > half) distance -= totalSlides;
      if (distance < -half) distance += totalSlides;
      return distance;
    }

    function measure() {
      const settings = getSettings();
      const viewportWidth = viewport.offsetWidth;
      const gap = readGap();

      const activeSlideWidth = viewportWidth * settings.activeWidth;
      const siblingSlideWidth = viewportWidth * settings.siblingWidth;
      const farSlideWidth = Math.max(0, (viewportWidth - activeSlideWidth - 2 * siblingSlideWidth - 4 * gap) / 2);

      slideWidth = activeSlideWidth;

      const visibleSlots = [
        { slot: -2, width: farSlideWidth },
        { slot: -1, width: siblingSlideWidth },
        { slot: 0, width: activeSlideWidth },
        { slot: 1, width: siblingSlideWidth },
        { slot: 2, width: farSlideWidth },
      ];

      let x = 0;
      visibleSlots.forEach((def, i) => {
        slotCenters[def.slot] = x + def.width / 2;
        slotWidths[def.slot] = def.width;
        if (i < visibleSlots.length - 1) x += def.width + gap;
      });

      slotCenters[-3] = slotCenters[-2] - farSlideWidth - gap;
      slotWidths[-3] = farSlideWidth;
      slotCenters[3] = slotCenters[2] + farSlideWidth + gap;
      slotWidths[3] = farSlideWidth;

      slides.forEach((slide) => (slide.style.width = slideWidth + "px"));
    }

    function getSlideProps(offset) {
      const clamped = Math.max(-3, Math.min(3, offset));
      const clipAmount = Math.max(0, (slideWidth - slotWidths[clamped]) / 2);
      return {
        x: slotCenters[clamped] - slideWidth / 2,
        "--clip": clipAmount,
        zIndex: 10 - Math.abs(clamped),
      };
    }

    function layout(animate, previousIndex) {
      slides.forEach((slide, index) => {
        const offset = getOffset(index);

        if (offset < -3 || offset > 3) {
          if (animate && previousIndex !== undefined) {
            const previousOffset = getOffset(index, previousIndex);
            if (previousOffset >= -2 && previousOffset <= 2) {
              const exitSlot = previousOffset < 0 ? -3 : 3;
              gsap.to(slide, { ...getSlideProps(exitSlot), duration, ease, overwrite: true });
              return;
            }
          }
          gsap.set(slide, getSlideProps(offset < 0 ? -3 : 3));
          return;
        }

        const props = getSlideProps(offset);
        slide.setAttribute("data-status", offset === 0 ? "active" : "inactive");
        // Only the middle slide's picture can be tabbed to (image-zoom.js makes them focusable)
        slide.querySelectorAll("[tabindex]").forEach((el) => (el.tabIndex = offset === 0 && !el.closest('[aria-hidden="true"]') ? 0 : -1));

        if (animate) gsap.to(slide, { ...props, duration, ease, overwrite: true });
        else gsap.set(slide, props);
      });
    }

    function goTo(targetIndex) {
      const normalizedTarget = ((targetIndex % totalSlides) + totalSlides) % totalSlides;
      if (isAnimating || normalizedTarget === activeIndex) return;
      isAnimating = true;

      const previousIndex = activeIndex;
      const travelDirection = getOffset(normalizedTarget, previousIndex) > 0 ? 1 : -1;

      slides.forEach((slide, index) => {
        const currentOffset = getOffset(index, previousIndex);
        const nextOffset = getOffset(index, normalizedTarget);
        const wasInRange = currentOffset >= -3 && currentOffset <= 3;
        const willBeVisible = nextOffset >= -2 && nextOffset <= 2;

        if (!wasInRange && willBeVisible) {
          gsap.set(slide, getSlideProps(travelDirection > 0 ? 3 : -3));
        }

        const wasInvisible = Math.abs(currentOffset) >= 3;
        const willBeStaging = Math.abs(nextOffset) === 3;
        const crossesSides = currentOffset * nextOffset < 0;
        if (wasInvisible && willBeStaging && crossesSides) {
          gsap.set(slide, getSlideProps(nextOffset > 0 ? 3 : -3));
        }
      });

      activeIndex = normalizedTarget;
      layout(true, previousIndex);
      gsap.delayedCall(duration + 0.05, () => (isAnimating = false));
    }

    if (prevButton) prevButton.addEventListener("click", () => goTo(activeIndex - 1));
    if (nextButton) nextButton.addEventListener("click", () => goTo(activeIndex + 1));

    slides.forEach((slide, index) => {
      slide.addEventListener("click", () => {
        if (index !== activeIndex) goTo(index);
      });
    });

    // Only the slider in the middle of the window answers the arrow keys
    document.addEventListener("keydown", (event) => {
      if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
      const box = wrapper.getBoundingClientRect();
      const middle = window.innerHeight / 2;
      if (box.top > middle || box.bottom < middle) return;
      if (event.key === "ArrowLeft") goTo(activeIndex - 1);
      if (event.key === "ArrowRight") goTo(activeIndex + 1);
    });

    let resizeTimer;
    window.addEventListener("resize", () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        measure();
        layout(false);
      }, 100);
    });

    measure();
    layout(false);
  }
}

document.addEventListener("DOMContentLoaded", initCascadingSlider);
