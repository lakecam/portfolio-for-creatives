/* ----------------------------------------------------------------
   Drawn Line
   ----------------------------------------------------------------
   The line down Spriig's research findings, drawn as if by hand:
   it wobbles a little and draws itself down the list as you scroll,
   using Motion (motion.dev). Each finding comes in once the line
   reaches its bullet, and stays. With reduced motion the line and
   the findings are simply there.

   To use: <ul data-drawn-line> with a bullet at the top left of
   each <li>.

   Related files:
     • CSS: styles/drawn-line.css
---------------------------------------------------------------- */

(() => {
  const lists = document.querySelectorAll("[data-drawn-line]");
  if (!lists.length || !window.Motion) return;
  const { animate, scroll } = window.Motion;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const svgNS = "http://www.w3.org/2000/svg";

  // The same wobble every visit, so the line looks drawn once, not redrawn
  let seed = 7;
  const random = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };

  lists.forEach((list) => {
    const items = [...list.children];
    if (items.length < 2) return;

    const svg = document.createElementNS(svgNS, "svg");
    svg.classList.add("drawn-line");
    svg.setAttribute("aria-hidden", "true");
    const path = document.createElementNS(svgNS, "path");
    svg.append(path);
    list.prepend(svg);

    let stops = []; // Where each bullet sits along the line, 0 to 1

    // A gently wavering stroke from the first bullet to the last,
    // with a point every 28px or so, each nudged a little off centre
    function draw() {
      const top = items[0].offsetTop + 9;
      const bottom = items[items.length - 1].offsetTop + 9;
      const height = bottom - top;
      svg.style.top = `${top}px`;
      svg.style.height = `${height}px`;
      svg.setAttribute("viewBox", `0 0 18 ${height}`);

      seed = 7;
      const steps = Math.max(2, Math.round(height / 28));
      let d = "M9 0";
      let prevX = 9;
      for (let i = 1; i <= steps; i++) {
        const y = (height * i) / steps;
        const x = i === steps ? 9 : 9 + (random() - 0.5) * 2.4;
        const midY = y - height / steps / 2;
        d += ` Q${(prevX + (random() - 0.5) * 2).toFixed(2)} ${midY.toFixed(1)} ${x.toFixed(2)} ${y.toFixed(1)}`;
        prevX = x;
      }
      path.setAttribute("d", d);
      stops = items.map((item) => (item.offsetTop + 9 - top) / height);
    }

    draw();
    window.addEventListener("resize", draw);

    if (reduced) {
      list.classList.add("is-drawn");
      return;
    }

    // Each finding comes in once, as the line arrives at its bullet
    const shown = new Set();
    const reveal = (i) => {
      if (shown.has(i)) return;
      shown.add(i);
      animate(items[i], { opacity: [0, 1], y: [12, 0] }, { type: "spring", bounce: 0, visualDuration: 0.5 });
    };

    // The line follows the scroll: its tip stays about two thirds of
    // the way down the screen, so each finding comes in as it gets there
    const options = { target: svg, offset: ["start 68%", "end 68%"] };
    scroll(animate(path, { pathLength: [0, 1] }, { ease: "linear" }), options);
    scroll((progress) => {
      stops.forEach((stop, i) => {
        if (progress >= stop - 0.02) reveal(i);
      });
    }, options);

    list.classList.add("is-drawing");
  });
})();
