/* ----------------------------------------------------------------
   Sticker Effect
   ----------------------------------------------------------------
   Sticker Effect on Click (Osmo Supply), fitted to this site.

   Instead of placing stickers on click, each pet sticker on the About
   page rolls on from one corner the first time it scrolls into view,
   and peels up from wherever it's grabbed while it's being dragged
   (about-float.js does the dragging). The roll is drawn on a canvas
   over the image, then the image takes over again once it's flat.
   Shadows from the original are left out.

   Related files:
     • CSS: styles/sticker-effect.css
---------------------------------------------------------------- */

function initStickerEffect() {
  const duration = 1.2;
  const rollEase = 3;
  const backingColor = "#FFFFFF";
  const startProgress = 0.2;
  const rollSteps = 50;
  const peelProgress = 0.72; // How much stays stuck down while it's held: 0.72 = 72%
  const peelDuration = 0.22;
  const pressDuration = 0.4;

  const images = [...document.querySelectorAll("[data-stickers-source]")];
  if (!images.length) return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  // A canvas copy of the image that can be drawn partly rolled up.
  // The roll runs along `direction` (radians), so the rolled edge ends up on that side
  function createSticker(image, direction) {
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    let stickerWidth, stickerHeight, width, span, edge;
    function createContext() {
      const canvas = document.createElement("canvas");
      return canvas.getContext("2d");
    }

    const context = createContext();
    const sourceContext = createContext();
    const backContext = createContext();
    const rollContext = createContext();
    const [canvas, source, backing, roll] = [context, sourceContext, backContext, rollContext].map((context) => context.canvas);
    canvas.className = "sticker-effect__item";
    canvas.setAttribute("aria-hidden", "true");
    canvas.dataset.stickersItem = "";
    // Turned back so the flat sticker lines up with the image underneath
    canvas.style.setProperty("--sticker-rotation", `${-(direction * 180) / Math.PI}deg`);

    function resize(size) {
      stickerWidth = size * ratio;
      stickerHeight = (stickerWidth * image.naturalHeight) / image.naturalWidth;
      width = Math.ceil(Math.hypot(stickerWidth, stickerHeight));
      [canvas, source, backing, roll].forEach((surface) => {
        surface.width = surface.height = width;
      });
      canvas.style.width = canvas.style.height = `${width / ratio}px`;

      // Rotate the artwork into the roll direction, then counter-rotate the displayed canvas.
      sourceContext.translate(width / 2, width / 2);
      sourceContext.rotate(direction);
      sourceContext.drawImage(image, -stickerWidth / 2, -stickerHeight / 2, stickerWidth, stickerHeight);
      backContext.drawImage(source, 0, 0);
      backContext.globalCompositeOperation = "source-atop";
      backContext.fillStyle = backingColor;
      backContext.fillRect(0, 0, width, width);
      span = Math.abs(Math.sin(direction)) * stickerWidth + Math.abs(Math.cos(direction)) * stickerHeight;
      edge = (width - span) / 2;
    }

    function draw(progress) {
      context.clearRect(0, 0, width, width);
      if (progress >= 1) {
        context.drawImage(source, 0, 0, width, width);
        return;
      }

      const front = edge + span * progress;
      const remaining = edge + span - front;
      const bend = 2.9 * Math.pow(Math.min(1, (1 - progress) / 0.18), 0.65);
      const radius = Math.min(stickerWidth * 0.115, remaining / bend);
      if (front > 0) {
        context.drawImage(source, 0, 0, width, front, 0, 0, width, front);
      }

      rollContext.clearRect(0, 0, width, width);
      // Keep the paper tightly rolled until the last edge releases and relaxes flat.
      const project = (angle) => front + radius * (Math.sin(angle) - (1 - Math.cos(angle)) * 0.42);
      for (let index = 0; index < rollSteps; index++) {
        const angle = (index / rollSteps) * bend;
        const nextAngle = ((index + 1) / rollSteps) * bend;
        const sourceY = front + angle * radius;
        const sourceHeight = (nextAngle - angle) * radius;
        const top = project(angle);
        const bottom = project(nextAngle);
        const back = Math.cos(angle) - 0.42 * Math.sin(angle) < 0;
        const texture = back ? backing : source;
        rollContext.drawImage(texture, 0, sourceY, width, sourceHeight, 0, Math.min(top, bottom), width, Math.max(0.35, Math.abs(bottom - top)) + 0.35);
      }

      const shading = rollContext.createLinearGradient(0, front - radius * 0.84, 0, front + radius * 0.67);
      shading.addColorStop(0, "rgba(255, 255, 255, .2)");
      shading.addColorStop(0.25, "rgba(0, 0, 0, 0)");
      shading.addColorStop(1, "rgba(0, 0, 0, .25)");
      rollContext.globalCompositeOperation = "source-atop";
      rollContext.globalAlpha = Math.min(1, bend / 2.8);
      rollContext.fillStyle = shading;
      rollContext.fillRect(0, 0, width, width);
      rollContext.globalAlpha = 1;
      rollContext.globalCompositeOperation = "source-over";

      context.drawImage(roll, 0, 0, width, width);
    }

    // Sit exactly over the image, moved and turned the same way
    function follow() {
      const style = getComputedStyle(image);
      canvas.style.left = `${image.offsetLeft + image.offsetWidth / 2 - canvas.offsetWidth / 2}px`;
      canvas.style.top = `${image.offsetTop + image.offsetHeight / 2 - canvas.offsetHeight / 2}px`;
      canvas.style.translate = style.translate;
      canvas.style.rotate = style.rotate;
      canvas.style.zIndex = style.zIndex;
    }

    resize(image.offsetWidth);
    image.offsetParent.append(canvas);
    follow();

    return { canvas, draw, follow };
  }

  // Animate the progress from one value to another, then call done
  function tween(sticker, from, to, seconds, ease, done) {
    const start = performance.now();
    let frame;
    function animate(now) {
      const time = Math.min(1, (now - start) / (seconds * 1000));
      sticker.progress = to - (to - from) * Math.pow(1 - time, ease);
      sticker.follow();
      sticker.draw(sticker.progress);
      if (time < 1) frame = requestAnimationFrame(animate);
      else done?.();
    }
    frame = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(frame);
  }

  // Rolls on from a random corner the first time it's seen
  function place(image) {
    if (!image.offsetParent || !image.naturalWidth || !(image.offsetWidth > 0)) {
      image.removeAttribute("data-stickers-status");
      return;
    }
    const direction = ((45 + Math.floor(Math.random() * 4) * 90) * Math.PI) / 180;
    const sticker = createSticker(image, direction);
    sticker.canvas.dataset.stickersStatus = "active";
    tween(sticker, startProgress, 1, duration, rollEase, () => {
      image.removeAttribute("data-stickers-status");
      sticker.canvas.remove();
    });
  }

  // Peels up from the point it's held while about-float.js drags it
  function peel(image, event) {
    if (image.hasAttribute("data-stickers-status") || !image.classList.contains("is-dragging")) return;

    // Point from the middle to where it was grabbed, in the image's own (unturned) frame,
    // so the roll's loose edge is the one under the cursor
    const box = image.getBoundingClientRect();
    const turn = (-(parseFloat(getComputedStyle(image).rotate) || 0) * Math.PI) / 180;
    const dx = event.clientX - (box.left + box.width / 2);
    const dy = event.clientY - (box.top + box.height / 2);
    const x = dx * Math.cos(turn) - dy * Math.sin(turn);
    const y = dx * Math.sin(turn) + dy * Math.cos(turn);
    const direction = Math.atan2(x, y);

    const sticker = createSticker(image, direction);
    image.setAttribute("data-stickers-status", "peeling");
    let stop = tween(sticker, 1, peelProgress, peelDuration, 2);
    let held = true;

    function hold() {
      if (!held) return;
      sticker.follow();
      requestAnimationFrame(hold);
    }
    requestAnimationFrame(hold);

    function press() {
      held = false;
      stop();
      tween(sticker, sticker.progress ?? 1, 1, pressDuration, rollEase, () => {
        image.removeAttribute("data-stickers-status");
        sticker.canvas.remove();
      });
    }
    image.addEventListener("pointerup", press, { once: true });
    image.addEventListener("pointercancel", press, { once: true });
  }

  images.forEach((image) => {
    image.setAttribute("data-stickers-status", "waiting");
    image.addEventListener("pointerdown", (event) => {
      if (event.button === 0) peel(image, event);
    });
  });

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        observer.unobserve(entry.target);
        const image = entry.target;
        if (image.complete) place(image);
        else image.addEventListener("load", () => place(image), { once: true });
      });
    },
    { threshold: 0.5 }
  );
  images.forEach((image) => observer.observe(image));
}

// Initialize Sticker Effect
document.addEventListener("DOMContentLoaded", () => {
  initStickerEffect();
});
