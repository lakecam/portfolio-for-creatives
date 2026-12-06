/**
 * Floating Objects
 *
 * Lets visitors pick up the floating objects on the About page and drop them anywhere.
 * The move goes in the "translate" property, so the float animation (which uses
 * "transform") keeps running on top of it.
 *
 * To customize:
 * 1. Give any image the class "about-float".
 * 2. Change each object's timing and wobble with the --float-time, --float-delay,
 *    --wobble and --bob variables in its style attribute.
 */

(() => {
  const items = document.querySelectorAll(".about-float");
  let topLayer = 10;

  items.forEach((item) => {
    let startX = 0;
    let startY = 0;
    let baseX = 0;
    let baseY = 0;

    item.addEventListener("pointerdown", (event) => {
      if (event.button !== 0) return;
      event.preventDefault();
      item.setPointerCapture(event.pointerId);
      startX = event.clientX;
      startY = event.clientY;
      baseX = Number(item.dataset.x || 0);
      baseY = Number(item.dataset.y || 0);
      topLayer += 1;
      item.style.zIndex = topLayer;
      item.classList.add("is-dragging");
    });

    item.addEventListener("pointermove", (event) => {
      if (!item.hasPointerCapture(event.pointerId)) return;
      const x = baseX + event.clientX - startX;
      const y = baseY + event.clientY - startY;
      item.dataset.x = x;
      item.dataset.y = y;
      item.style.translate = `${x}px ${y}px`;
    });

    const drop = (event) => {
      if (item.hasPointerCapture(event.pointerId)) {
        item.releasePointerCapture(event.pointerId);
      }
      item.classList.remove("is-dragging");
    };

    item.addEventListener("pointerup", drop);
    item.addEventListener("pointercancel", drop);
  });
})();
