/* ----------------------------------------------------------------
   Playground 3D
   ----------------------------------------------------------------
   Scrolling over the model would zoom it instead of moving down the
   page. So zoom starts off, turns on once the model is clicked or
   tapped, and turns off again when the pointer leaves it.

   Double-click (or double-tap) a part of the model to turn and zoom
   around that spot. Double-click the background to go back.

   Related files:
     • CSS: styles/playground-3d.css
---------------------------------------------------------------- */

document.querySelectorAll(".playground-3d").forEach((viewer) => {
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
