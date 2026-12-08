/* ----------------------------------------------------------------
   Playground 3D
   ----------------------------------------------------------------
   The 3D viewer (model-viewer) is a big script, so it only loads
   once the model comes near the screen. Until then the card shows
   a still render of the same view.

   Scrolling over the model would zoom it instead of moving down the
   page. So zoom starts off, turns on once the model is clicked or
   tapped, and turns off again when the pointer leaves it.

   Double-click (or double-tap) a part of the model to turn and zoom
   around that spot. Double-click the background to go back.

   Related files:
     • CSS: styles/playground-3d.css
---------------------------------------------------------------- */

const viewerScript = "https://cdnjs.cloudflare.com/ajax/libs/model-viewer/4.4.0/model-viewer.min.js";
const viewers = document.querySelectorAll(".playground-3d");

const viewerObserver = new IntersectionObserver(
  (entries) => {
    if (!entries.some((entry) => entry.isIntersecting)) return;

    const script = document.createElement("script");
    script.type = "module";
    script.src = viewerScript;
    document.head.append(script);
    viewerObserver.disconnect();
  },
  {
    // Starts loading a screen ahead so it's ready by the time it's seen
    rootMargin: "100% 0px",
  },
);

// Slowly turns on its own so it's clear it's live, unless motion is reduced.
// It stops while being dragged and picks up again a few seconds after.
const playgroundStill = window.matchMedia("(prefers-reduced-motion: reduce)");

viewers.forEach((viewer) => {
  viewerObserver.observe(viewer);

  if (!playgroundStill.matches) {
    viewer.setAttribute("auto-rotate", "");
    viewer.setAttribute("auto-rotate-delay", "4000");
    viewer.setAttribute("rotation-per-second", "6deg");
  }

  const zoomOn = () => {
    viewer.removeAttribute("disable-zoom");
    viewer.classList.add("is-zooming");
  };

  const zoomOff = () => {
    viewer.setAttribute("disable-zoom", "");
    viewer.classList.remove("is-zooming");
  };

  viewer.addEventListener("pointerdown", zoomOn);
  viewer.addEventListener("focus", zoomOn);
  viewer.addEventListener("pointerleave", zoomOff);
  viewer.addEventListener("blur", zoomOff);

  viewer.addEventListener("dblclick", (event) => {
    const box = viewer.getBoundingClientRect();
    const hit = viewer.positionAndNormalFromPoint(event.clientX - box.left, event.clientY - box.top);

    if (hit) {
      const { x, y, z } = hit.position;
      viewer.cameraTarget = `${x}m ${y}m ${z}m`;
    } else {
      viewer.cameraTarget = viewer.getAttribute("camera-target");
      viewer.cameraOrbit = viewer.getAttribute("camera-orbit");
    }
  });
});
