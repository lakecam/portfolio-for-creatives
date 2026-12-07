/* ----------------------------------------------------------------
   Playground 3D
   ----------------------------------------------------------------
   Scrolling over the model would zoom it instead of moving down the
   page. So zoom starts off, turns on once the model is clicked or
   tapped, and turns off again when the pointer leaves it.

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
});
