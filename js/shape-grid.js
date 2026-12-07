/* ------------------------------------------------------------------- */
/* Shape Grid                                                          */
/* A square grid that drifts slowly on the diagonal. Cells near the    */
/* mouse light up and fade out behind it.                              */
/*                                                                     */
/* Usage: <div data-shape-grid></div>                                  */
/* Colours and size come from CSS: --grid-line, --grid-hover and       */
/* --grid-cell (see shape-grid.css).                                   */
/*                                                                     */
/* Based on Shape Grid from React Bits, (c) 2026 David Haz,            */
/* MIT + Commons Clause.                                               */
/* Changed from the original: plain JS, squares only, no tilt.         */
/* Needs shape-grid.css. Safely delete this file if unused.            */
/* ------------------------------------------------------------------- */

(() => {
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const speed = 0.25; // Pixels per frame at 60fps
  const radius = 1.5; // Cells lit around the mouse
  const trail = 0.6; // Seconds for a lit cell to fade

  const smoothstep = (a, b, x) => {
    const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
    return t * t * (3 - 2 * t);
  };

  function startShapeGrid(box) {
    const canvas = document.createElement("canvas");
    canvas.className = "shape-grid-canvas";
    canvas.setAttribute("aria-hidden", "true");
    box.appendChild(canvas);
    const ctx = canvas.getContext("2d");

    const css = getComputedStyle(box);
    const lineColor = css.getPropertyValue("--grid-line").trim() || "rgb(255 255 255 / 0.3)";
    const hoverColor = css.getPropertyValue("--grid-hover").trim() || "#ffffff";
    const size = parseFloat(css.getPropertyValue("--grid-cell")) || 40;

    let width = 1;
    let height = 1;
    let offset = 0;
    let last = 0;
    let raf = 0;
    let visible = false;
    let inside = false;
    let power = 0;
    let pointerX = 0;
    let pointerY = 0;
    const lit = new Map();

    const resize = () => {
      width = Math.max(1, box.clientWidth);
      height = Math.max(1, box.clientHeight);
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      canvas.style.width = width + "px";
      canvas.style.height = height + "px";
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    };

    // Light the cells around the mouse, and fade the rest
    const light = (dt) => {
      const decay = Math.exp(-dt / trail);
      for (const [key, value] of lit) {
        if (value * decay < 0.004) lit.delete(key);
        else lit.set(key, value * decay);
      }
      if (power < 0.01) return;
      const wx = pointerX + offset;
      const wy = pointerY + offset;
      const ci = Math.floor(wx / size);
      const cj = Math.floor(wy / size);
      const reach = radius * size;
      for (let i = ci - 3; i <= ci + 3; i++) {
        for (let j = cj - 3; j <= cj + 3; j++) {
          const d = Math.hypot((i + 0.5) * size - wx, (j + 0.5) * size - wy);
          let value = smoothstep(reach, reach * 0.15, d);
          if (i === ci && j === cj) value = 1;
          value *= power;
          const key = i + "," + j;
          if (value > (lit.get(key) || 0)) lit.set(key, value);
        }
      }
    };

    const draw = () => {
      ctx.clearRect(0, 0, width, height);
      const shift = offset % size;

      ctx.beginPath();
      for (let x = -shift; x <= width + size; x += size) {
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
      }
      for (let y = -shift; y <= height + size; y += size) {
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
      }
      ctx.lineWidth = 1;
      ctx.strokeStyle = lineColor;
      ctx.stroke();

      ctx.strokeStyle = hoverColor;
      ctx.fillStyle = hoverColor;
      ctx.shadowColor = hoverColor;
      for (const [key, value] of lit) {
        const [i, j] = key.split(",").map(Number);
        const x = i * size - offset;
        const y = j * size - offset;
        ctx.globalAlpha = value * 0.15;
        ctx.fillRect(x, y, size, size);
        ctx.globalAlpha = value * 0.85;
        ctx.shadowBlur = 6 * value;
        ctx.strokeRect(x + 0.5, y + 0.5, size - 1, size - 1);
      }
      ctx.globalAlpha = 1;
      ctx.shadowBlur = 0;
    };

    const frame = (now) => {
      raf = 0;
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60;
      last = now;
      if (!reduceMotion) offset += speed * 60 * dt;
      power += ((inside ? 1 : 0) - power) * (1 - Math.exp(-(inside ? 10 : 5) * dt));
      light(dt);
      draw();

      // With reduced motion the grid stops once the trail has faded
      const still = reduceMotion && lit.size === 0 && power < 0.005;
      if (visible && !still) raf = requestAnimationFrame(frame);
      else last = 0;
    };

    const wake = () => {
      if (!raf && visible) raf = requestAnimationFrame(frame);
    };

    // The tile scales up on hover, so map the mouse back to the grid's own size
    window.addEventListener("pointermove", (event) => {
      if (event.pointerType !== "mouse") return;
      const rect = box.getBoundingClientRect();
      const x = ((event.clientX - rect.left) * width) / rect.width;
      const y = ((event.clientY - rect.top) * height) / rect.height;
      inside = x >= 0 && y >= 0 && x <= width && y <= height;
      if (inside) {
        pointerX = x;
        pointerY = y;
      }
      wake();
    }, { passive: true });

    new ResizeObserver(() => {
      resize();
      draw();
    }).observe(box);

    // Only animate while the grid is on screen
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      wake();
    }).observe(box);

    resize();
    draw();
  }

  document.querySelectorAll("[data-shape-grid]").forEach(startShapeGrid);
})();
