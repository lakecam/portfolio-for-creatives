// Elastic Logo Pulse (adapted from Osmo Supply's Elastic Pulse Button)
// The logo stretches and springs back on hover. Holding it down keeps it
// squashed and pulsing until you let go.

function initLogoPulse() {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const canHover = window.matchMedia("(hover: hover) and (pointer: fine)");
  const longPressDelay = 400; // How long to hold before it starts pulsing (ms)

  document.querySelectorAll("[data-elastic-pulse-btn]").forEach((btn) => {
    const target = btn.querySelector("[data-elastic-pulse-target]") || btn;
    let hoverLocked = false;
    let isHeld = false;
    let holdTimer;
    let timeline;

    // The stretch follows the logo's size, so it matches on phones and desktop
    function stretched() {
      const w = target.offsetWidth;
      const h = target.offsetHeight;
      const stretch = 0.55 * h;
      return { scaleX: (w + stretch) / w, scaleY: (h - stretch * 0.33) / h };
    }

    const spring = { scaleX: 1, scaleY: 1, duration: 1, ease: "elastic.out(1, 0.3)" };

    function newTimeline(options) {
      if (timeline) timeline.kill();
      timeline = gsap.timeline(options);
      return timeline;
    }

    function pulse() {
      newTimeline()
        .to(target, { ...stretched(), duration: 0.1, ease: "power1.out" })
        .to(target, spring);
    }

    function press(event) {
      if (event.button !== 0) return;
      isHeld = true;
      newTimeline().to(target, { ...stretched(), duration: 0.15, ease: "power1.out" });

      holdTimer = setTimeout(() => {
        newTimeline({ repeat: -1 })
          .to(target, { ...spring, duration: 0.7 })
          .to(target, { ...stretched(), duration: 0.15, ease: "power1.out" });
      }, longPressDelay);
    }

    function release() {
      if (!isHeld) return;
      isHeld = false;
      clearTimeout(holdTimer);
      newTimeline().to(target, spring);
    }

    btn.addEventListener("mouseenter", () => {
      if (!canHover.matches || hoverLocked || isHeld) return;
      hoverLocked = true;
      setTimeout(() => {
        hoverLocked = false;
      }, 500);
      pulse();
    });

    btn.addEventListener("pointerdown", press);
    btn.addEventListener("pointerleave", release);
    window.addEventListener("pointerup", release);
    window.addEventListener("pointercancel", release);

    // Stop the browser dragging the image or opening a long-press menu mid-hold
    btn.draggable = false;
    target.draggable = false;
    btn.addEventListener("contextmenu", (event) => {
      if (event.pointerType === "touch") event.preventDefault();
    });
  });
}

// Initialize Elastic Logo Pulse
document.addEventListener("DOMContentLoaded", () => {
  initLogoPulse();
});
