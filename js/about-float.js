/**
 * Floating Objects
 *
 * Lets visitors pick up the floating objects on the About page and drop them anywhere.
 * The move goes in the "translate" property, so the float animation (which uses
 * "transform") keeps running on top of it. The one picked up last sits on top of
 * the others, but always under the resume cards (z-index 40).
 *
 * The photos can also be turned: near a corner the cursor becomes a rotate arrow,
 * and dragging from there spins the photo around its middle (in "rotate").
 *
 * To customize:
 * 1. Give any image the class "about-float".
 * 2. Change each object's timing and wobble with the --float-time, --float-delay,
 *    --wobble and --bob variables in its style attribute.
 */

(() => {
  const items = document.querySelectorAll(".about-float");
  let pile = [];

  // Restack from 10 up, so the order never climbs past the cards
  const lift = (item) => {
    pile = pile.filter((other) => other !== item);
    pile.push(item);
    pile.forEach((other, index) => {
      other.style.zIndex = 10 + index;
    });
  };

  // Is the pointer near one of the photo's corners? Measured from its middle,
  // with its own turn taken back off, so it works however it's been moved or turned
  const nearCorner = (item, event) => {
    const width = item.offsetWidth;
    const height = item.offsetHeight;
    const box = item.getBoundingClientRect();
    const dx = event.clientX - (box.left + box.width / 2);
    const dy = event.clientY - (box.top + box.height / 2);
    const turn = (-Number(item.dataset.turn || 0) * Math.PI) / 180;
    const x = Math.abs(dx * Math.cos(turn) - dy * Math.sin(turn));
    const y = Math.abs(dx * Math.sin(turn) + dy * Math.cos(turn));
    const reach = Math.max(18, Math.min(width, height) * 0.18);
    return x > width / 2 - reach && x <= width / 2 && y > height / 2 - reach && y <= height / 2;
  };

  const angleTo = (item, event) => {
    const box = item.getBoundingClientRect();
    return (Math.atan2(event.clientY - (box.top + box.height / 2), event.clientX - (box.left + box.width / 2)) * 180) / Math.PI;
  };

  items.forEach((item) => {
    const turnable = item.matches(".about-photo, .about-pet");
    let mode = "move";
    let startX = 0;
    let startY = 0;
    let baseX = 0;
    let baseY = 0;
    let startAngle = 0;
    let baseTurn = 0;

    item.addEventListener("pointerdown", (event) => {
      if (event.button !== 0) return;
      event.preventDefault();
      item.setPointerCapture(event.pointerId);
      lift(item);

      if (turnable && nearCorner(item, event)) {
        mode = "turn";
        startAngle = angleTo(item, event);
        baseTurn = Number(item.dataset.turn || 0);
        item.classList.add("is-turning");
        return;
      }

      mode = "move";
      startX = event.clientX;
      startY = event.clientY;
      baseX = Number(item.dataset.x || 0);
      baseY = Number(item.dataset.y || 0);
      item.classList.add("is-dragging");
    });

    item.addEventListener("pointermove", (event) => {
      if (!item.hasPointerCapture(event.pointerId)) {
        // Just hovering: show the rotate cursor near the corners
        if (turnable) item.classList.toggle("is-turnable", nearCorner(item, event));
        return;
      }

      if (mode === "turn") {
        const turn = baseTurn + angleTo(item, event) - startAngle;
        item.dataset.turn = turn;
        item.style.rotate = `${turn}deg`;
        return;
      }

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
      item.classList.remove("is-dragging", "is-turning");
    };

    item.addEventListener("pointerup", drop);
    item.addEventListener("pointercancel", drop);
    item.addEventListener("pointerleave", () => item.classList.remove("is-turnable"));
  });
})();
