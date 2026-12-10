/**
 * Image Zoom
 *
 * On phones, a tapped picture opens full screen over a dark backdrop.
 * Pinch or double-tap to zoom, drag to look around, tap outside to close.
 *
 * To customize: add data-no-zoom to a picture to leave it out, and
 * change the look in image-zoom.css.
 */

(() => {
  const phone = window.matchMedia("(max-width: 767px)");
  // Skips icons and avatars (anything under 200px wide) and pictures that
  // already do something when tapped
  const pictures = [...document.querySelectorAll("main figure img, main .section-item img")].filter(
    (img) =>
      img.alt &&
      !(Number(img.getAttribute("width")) < 200) &&
      !img.closest(".before-after, .prism-carousel, a, button, [data-no-zoom]")
  );
  if (!pictures.length) return;

  const MAX_SCALE = 4;
  const DOUBLE_TAP_SCALE = 2.5;

  // The viewer is built once and reused for every picture
  const viewer = document.createElement("div");
  viewer.className = "image-zoom";
  viewer.setAttribute("role", "dialog");
  viewer.setAttribute("aria-modal", "true");
  viewer.setAttribute("aria-label", "Enlarged picture");
  viewer.hidden = true;
  viewer.innerHTML = `
    <button class="image-zoom-close" type="button" aria-label="Close">
      <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg>
    </button>
    <div class="image-zoom-stage"><img class="image-zoom-picture" alt="" /></div>
    <p class="image-zoom-hint">Pinch or double-tap to zoom</p>`;
  document.body.append(viewer);

  const closeButton = viewer.querySelector(".image-zoom-close");
  const stage = viewer.querySelector(".image-zoom-stage");
  const picture = viewer.querySelector(".image-zoom-picture");

  let scale = 1;
  let x = 0;
  let y = 0;
  let opener = null;
  let gesture = null;
  let lastTap = 0;
  let moved = false;
  const pointers = new Map();

  // Keeps the picture from being dragged past its own edges
  function clamp() {
    const maxX = Math.max(0, (picture.offsetWidth * scale - stage.clientWidth) / 2);
    const maxY = Math.max(0, (picture.offsetHeight * scale - stage.clientHeight) / 2);
    x = Math.min(maxX, Math.max(-maxX, x));
    y = Math.min(maxY, Math.max(-maxY, y));
  }

  function draw() {
    clamp();
    picture.style.transform = `translate(${x}px, ${y}px) scale(${scale})`;
    viewer.classList.toggle("is-zoomed", scale > 1);
  }

  // Zooms toward a point on screen, so the spot under the fingers stays put
  function zoomTo(next, pointX, pointY) {
    const rect = stage.getBoundingClientRect();
    const offsetX = pointX - rect.left - rect.width / 2;
    const offsetY = pointY - rect.top - rect.height / 2;
    const ratio = next / scale;
    x = offsetX - (offsetX - x) * ratio;
    y = offsetY - (offsetY - y) * ratio;
    scale = next;
    draw();
  }

  function open(img) {
    opener = img;
    picture.src = img.currentSrc || img.src;
    picture.alt = img.alt;
    scale = 1;
    x = 0;
    y = 0;
    draw();
    viewer.hidden = false;
    document.documentElement.classList.add("image-zoom-open");
    requestAnimationFrame(() => viewer.classList.add("is-open"));
    closeButton.focus({ preventScroll: true });
  }

  function close() {
    viewer.classList.remove("is-open", "is-zoomed");
    document.documentElement.classList.remove("image-zoom-open");
    pointers.clear();
    setTimeout(() => {
      viewer.hidden = true;
    }, 200);
    if (opener) opener.focus({ preventScroll: true });
  }

  // Only phones get the tap target, larger screens show pictures big enough
  function setUp() {
    pictures.forEach((img) => {
      if (phone.matches) {
        img.classList.add("is-zoomable");
        img.setAttribute("role", "button");
        // Slider copies and side slides stay clickable but out of the tab order
        img.setAttribute("tabindex", img.closest('[aria-hidden="true"], [data-status="inactive"]') ? "-1" : "0");
        img.setAttribute("aria-label", `Enlarge picture: ${img.alt}`);
      } else {
        img.classList.remove("is-zoomable");
        img.removeAttribute("role");
        img.removeAttribute("tabindex");
        img.removeAttribute("aria-label");
      }
    });
  }
  setUp();
  phone.addEventListener("change", setUp);

  pictures.forEach((img) => {
    img.addEventListener("click", () => {
      if (phone.matches) open(img);
    });
    img.addEventListener("keydown", (event) => {
      if (phone.matches && (event.key === "Enter" || event.key === " ")) {
        event.preventDefault();
        open(img);
      }
    });
  });

  closeButton.addEventListener("click", close);
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !viewer.hidden) close();
  });

  // One finger drags, two fingers pinch
  stage.addEventListener("pointerdown", (event) => {
    stage.setPointerCapture(event.pointerId);
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    moved = false;
    const [a, b] = [...pointers.values()];
    gesture = b
      ? { distance: Math.hypot(a.x - b.x, a.y - b.y), scale }
      : { startX: event.clientX, startY: event.clientY, x, y };
  });

  stage.addEventListener("pointermove", (event) => {
    if (!pointers.has(event.pointerId) || !gesture) return;
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    const [a, b] = [...pointers.values()];

    if (b && gesture.distance) {
      moved = true;
      const next = Math.min(MAX_SCALE, Math.max(1, (gesture.scale * Math.hypot(a.x - b.x, a.y - b.y)) / gesture.distance));
      zoomTo(next, (a.x + b.x) / 2, (a.y + b.y) / 2);
    } else if (!b && gesture.startX !== undefined) {
      const dx = event.clientX - gesture.startX;
      const dy = event.clientY - gesture.startY;
      if (Math.hypot(dx, dy) > 6) moved = true;
      if (scale > 1) {
        x = gesture.x + dx;
        y = gesture.y + dy;
        draw();
      }
    }
  });

  function lift(event) {
    if (!pointers.has(event.pointerId)) return;
    pointers.delete(event.pointerId);
    if (pointers.size) {
      // One finger left after a pinch carries on as a drag
      const [a] = [...pointers.values()];
      gesture = { startX: a.x, startY: a.y, x, y };
      return;
    }
    gesture = null;
    if (moved || event.type === "pointercancel") return;

    const now = Date.now();
    if (now - lastTap < 300) {
      lastTap = 0;
      if (scale > 1) {
        scale = 1;
        x = 0;
        y = 0;
        draw();
      } else {
        zoomTo(DOUBLE_TAP_SCALE, event.clientX, event.clientY);
      }
      return;
    }
    lastTap = now;

    // A single tap on the backdrop closes, once it's clear it wasn't a double tap
    if (event.target !== picture && scale === 1) {
      setTimeout(() => {
        if (lastTap === now) close();
      }, 300);
    }
  }
  stage.addEventListener("pointerup", lift);
  stage.addEventListener("pointercancel", lift);
})();
