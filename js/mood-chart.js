/* ----------------------------------------------------------------
   Mood chart
   ----------------------------------------------------------------
   Based on the annotated line chart block (stats-20) from React
   Bits Pro, written in plain JS so it works without React. The
   grid, timing and hover line follow Bklit's charts.

   Draws a smooth line through the dot of each step, with a soft
   fill under it, and redraws it when the chart changes size. The
   first time the chart scrolls into view the line draws in from
   the left and each quote pops up as the line reaches it. With a
   mouse, a dashed line snaps to the nearest step and brings its
   quote forward.

   Without JS the dots and quotes still show, just with no line.
   Reduced motion shows everything at once.

   To use: an ol.mood-chart holding an svg.mood-chart-line (in an li, with a
   path.mood-chart-fill and a path.mood-chart-stroke) and one
   li.mood-chart-step per step, each with a .mood-chart-dot and
   --mood set from 0 (top) to 100 (bottom).

   Related files:
     • CSS: styles/mood-chart.css
---------------------------------------------------------------- */

(() => {
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const mouse = window.matchMedia("(hover: hover) and (pointer: fine)");

  // How far into the draw the line reaches a given share of the width,
  // for the same cubic-bezier(0.85, 0, 0.15, 1) the CSS uses
  const bezier = (a, b, t) => 3 * a * t * (1 - t) ** 2 + 3 * b * t * t * (1 - t) + t ** 3;
  const reachedAt = (share) => {
    let lo = 0;
    let hi = 1;
    for (let i = 0; i < 20; i++) {
      const mid = (lo + hi) / 2;
      if (bezier(0, 1, mid) < share) lo = mid;
      else hi = mid;
    }
    return bezier(0.85, 0.15, lo);
  };

  // Smooth curve through the points that never overshoots them
  // (monotone cubic, the same one the original block uses)
  const curve = (points) => {
    const n = points.length;
    const dx = [];
    const slope = [];
    for (let i = 0; i < n - 1; i++) {
      dx.push(points[i + 1][0] - points[i][0]);
      slope.push((points[i + 1][1] - points[i][1]) / dx[i]);
    }
    const tangent = new Array(n).fill(0);
    tangent[0] = slope[0];
    tangent[n - 1] = slope[n - 2];
    for (let i = 1; i < n - 1; i++) {
      if (slope[i - 1] * slope[i] > 0) {
        const w1 = 2 * dx[i] + dx[i - 1];
        const w2 = dx[i] + 2 * dx[i - 1];
        tangent[i] = (w1 + w2) / (w1 / slope[i - 1] + w2 / slope[i]);
      }
    }
    let d = `M${points[0][0]},${points[0][1]}`;
    for (let i = 0; i < n - 1; i++) {
      const [x0, y0] = points[i];
      const [x1, y1] = points[i + 1];
      const h = dx[i] / 3;
      d += `C${x0 + h},${y0 + tangent[i] * h} ${x1 - h},${y1 - tangent[i + 1] * h} ${x1},${y1}`;
    }
    return d;
  };

  document.querySelectorAll(".mood-chart").forEach((chart) => {
    const svg = chart.querySelector(".mood-chart-line");
    const fill = chart.querySelector(".mood-chart-fill");
    const stroke = chart.querySelector(".mood-chart-stroke");
    const steps = [...chart.querySelectorAll(".mood-chart-step")];
    const dots = steps.map((step) => step.querySelector(".mood-chart-dot"));
    const cross = document.createElement("span");
    cross.className = "mood-chart-cross";
    cross.setAttribute("aria-hidden", "true");
    chart.prepend(cross);
    let points = [];

    const draw = () => {
      const box = svg.getBoundingClientRect();
      if (!box.width || !box.height) return;
      svg.setAttribute("viewBox", `0 0 ${box.width} ${box.height}`);

      points = dots.map((dot) => {
        const r = dot.getBoundingClientRect();
        return [r.left + r.width / 2 - box.left, r.top + r.height / 2 - box.top];
      });
      const line = curve(points);
      const first = points[0];
      const last = points[points.length - 1];
      stroke.setAttribute("d", line);
      fill.setAttribute("d", `${line}L${last[0]},${box.height}L${first[0]},${box.height}Z`);

      // Each quote shows as the line reaches its dot
      const time = parseFloat(getComputedStyle(chart).getPropertyValue("--draw")) || 1.1;
      steps.forEach((step, i) => {
        step.style.setProperty("--delay", `${(reachedAt(points[i][0] / box.width) * time).toFixed(2)}s`);
      });
    };

    // Hover line: drop from the step nearest the pointer
    let active = null;
    const show = (event) => {
      if (!mouse.matches || !points.length) return;
      const x = event.clientX - svg.getBoundingClientRect().left;
      let nearest = 0;
      points.forEach((point, i) => {
        if (Math.abs(point[0] - x) < Math.abs(points[nearest][0] - x)) nearest = i;
      });
      if (active === steps[nearest]) return;
      if (active) active.classList.remove("is-active");
      active = steps[nearest];
      active.classList.add("is-active");
      // Jump straight to the first step, then glide between steps
      const entering = !chart.classList.contains("is-hovering");
      if (entering) cross.style.transition = "none";
      cross.style.setProperty("--cross-x", `${points[nearest][0]}px`);
      cross.style.setProperty("--cross-y", `${points[nearest][1]}px`);
      if (entering) {
        cross.getBoundingClientRect();
        cross.style.transition = "";
      }
      chart.classList.add("is-hovering");
    };
    const hide = () => {
      if (active) active.classList.remove("is-active");
      active = null;
      chart.classList.remove("is-hovering");
    };
    chart.addEventListener("pointermove", show);
    chart.addEventListener("pointerleave", hide);

    draw();
    new ResizeObserver(draw).observe(chart);

    if (reduced) return;
    chart.classList.add("is-waiting");
    const watch = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        watch.disconnect();
        draw();
        chart.classList.add("is-drawn");
        chart.classList.remove("is-waiting");
      },
      { rootMargin: "0px 0px -20% 0px" }
    );
    watch.observe(chart);
  });
})();
