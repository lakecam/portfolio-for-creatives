/**
 * Glass Float
 *
 * Lets visitors pick up the floating glass icons and drop them anywhere.
 * The move goes in the "translate" property, so the float animation (which uses
 * "transform") keeps running on top of it.
 *
 * To customize:
 * 1. Put the icons in a <div class="glass-float-layer"> inside a full-width section.
 * 2. Give each icon the class "glass-float", then set its place with left and top,
 *    and its --size, --tilt, --float-time, --float-delay and --bob in its style attribute.
 */

(() => {
  const icons = document.querySelectorAll(".glass-float");
  let topLayer = 2;

  icons.forEach((icon) => {
    let startX = 0;
    let startY = 0;
    let baseX = 0;
    let baseY = 0;

    icon.addEventListener("pointerdown", (event) => {
      if (event.button !== 0) return;
      event.preventDefault();
      icon.setPointerCapture(event.pointerId);
      startX = event.clientX;
      startY = event.clientY;
      baseX = Number(icon.dataset.x || 0);
      baseY = Number(icon.dataset.y || 0);
      topLayer += 1;
      icon.style.zIndex = topLayer;
      icon.classList.add("is-dragging");
    });

    icon.addEventListener("pointermove", (event) => {
      if (!icon.hasPointerCapture(event.pointerId)) return;
      const x = baseX + event.clientX - startX;
      const y = baseY + event.clientY - startY;
      icon.dataset.x = x;
      icon.dataset.y = y;
      icon.style.translate = `${x}px ${y}px`;
    });

    const drop = (event) => {
      if (icon.hasPointerCapture(event.pointerId)) {
        icon.releasePointerCapture(event.pointerId);
      }
      icon.classList.remove("is-dragging");
    };

    icon.addEventListener("pointerup", drop);
    icon.addEventListener("pointercancel", drop);
  });
})();
