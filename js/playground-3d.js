/* ----------------------------------------------------------------
   Playground 3D
   ----------------------------------------------------------------
   The 3D viewer (model-viewer) is a big script, so it only loads
   once the model comes near the screen. Until then the window
   shows a still render of the same view.

   Scrolling over the model would zoom it instead of moving down the
   page. So zoom starts off, turns on once the model is clicked or
   tapped, and turns off again when the pointer leaves it.

   Double-click (or double-tap) a part of the model to turn and zoom
   around that spot. Double-click the background to go back.

   The axis gizmo in the corner turns with the camera, the way it does
   in Blender (Z up), in Spriig's coral, lime and sky blue. Click it to
   go back.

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

// Axis directions in the model's space (Y up), with Blender's names
const gizmoAxes = [
  { name: "X", dir: [1, 0, 0], color: "#eb6f4d" },
  { name: "Y", dir: [0, 0, -1], color: "#bbd33f" },
  { name: "Z", dir: [0, 1, 0], color: "#8fc6e4" },
];

// Draws the axes as seen from the camera, far ends first
function drawGizmo(svg, theta, phi) {
  const right = [Math.cos(theta), 0, -Math.sin(theta)];
  const up = [-Math.cos(phi) * Math.sin(theta), Math.sin(phi), -Math.cos(phi) * Math.cos(theta)];
  const toCamera = [Math.sin(phi) * Math.sin(theta), Math.cos(phi), Math.sin(phi) * Math.cos(theta)];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

  const ends = [];
  gizmoAxes.forEach((axis) => {
    [1, -1].forEach((sign) => {
      const dir = axis.dir.map((n) => n * sign);
      ends.push({
        axis,
        front: sign === 1,
        x: dot(dir, right) * 20,
        y: -dot(dir, up) * 20,
        depth: dot(dir, toCamera),
      });
    });
  });
  ends.sort((a, b) => a.depth - b.depth);

  svg.innerHTML = ends
    .map(({ axis, front, x, y }) => {
      if (!front) {
        return `<circle cx="${x}" cy="${y}" r="4.5" fill="${axis.color}" opacity="0.35"></circle>`;
      }
      return `<line x1="0" y1="0" x2="${x}" y2="${y}" stroke="${axis.color}" stroke-width="2"></line>
        <circle cx="${x}" cy="${y}" r="6" fill="${axis.color}"></circle>
        <text x="${x}" y="${y}">${axis.name}</text>`;
    })
    .join("");
}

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
  };

  const zoomOff = () => {
    viewer.setAttribute("disable-zoom", "");
  };

  viewer.addEventListener("pointerdown", zoomOn);
  viewer.addEventListener("focus", zoomOn);
  viewer.addEventListener("pointerleave", zoomOff);
  viewer.addEventListener("blur", zoomOff);

  const gizmo = viewer.parentElement.querySelector(".playground-3d-gizmo");
  const gizmoSvg = gizmo.querySelector("svg");

  const resetView = () => {
    viewer.cameraTarget = viewer.getAttribute("camera-target");
    viewer.cameraOrbit = viewer.getAttribute("camera-orbit");
  };

  // Starts from the opening view until the viewer has loaded
  const [theta, phi] = viewer.getAttribute("camera-orbit").split(" ").map((value) => (parseFloat(value) * Math.PI) / 180);
  drawGizmo(gizmoSvg, theta, phi);

  viewer.addEventListener("camera-change", () => {
    const orbit = viewer.getCameraOrbit();
    drawGizmo(gizmoSvg, orbit.theta, orbit.phi);
  });

  gizmo.addEventListener("click", resetView);

  viewer.addEventListener("dblclick", (event) => {
    const box = viewer.getBoundingClientRect();
    const hit = viewer.positionAndNormalFromPoint(event.clientX - box.left, event.clientY - box.top);

    if (hit) {
      const { x, y, z } = hit.position;
      viewer.cameraTarget = `${x}m ${y}m ${z}m`;
    } else {
      resetView();
    }
  });
});
