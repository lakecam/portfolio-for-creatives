// About page: visitors can pick up the floating objects and drop them anywhere.
// The move is stored in the `translate` property, so the float animation
// (which uses `transform`) keeps running on top of it.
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
