/* ----------------------------------------------------------------
   Magic Transform
   ----------------------------------------------------------------
   Based on Magic Transform (React Bits Pro), written in plain JS so
   it works without React.

   The stream and the Inbox pulse are plain CSS. This file sends a
   capture from the Inbox to each room in turn: it arcs across,
   leaves a few bits behind it, and the room's outline flashes
   yellow as it lands. It only runs while it's on screen.

   Without JS, or with reduced motion, the picture stays as it is
   in the HTML, with a capture halfway to the middle room.

   To use: a .magic-transform holding a .magic-transform-flyer and
   three .magic-transform-room boxes. The styles are drawn on a
   634 x 240 grid, so the positions below use that grid too.

   Related files:
     • CSS: styles/magic-transform.css
---------------------------------------------------------------- */

(() => {
  const SETTINGS = {
    every: 3200, // One capture sorted every two pulses
    flight: 900, // Time in the air, in ms
    bits: 5,
  };

  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  document.querySelectorAll(".magic-transform").forEach((scene) => {
    const flyer = scene.querySelector(".magic-transform-flyer");
    const rooms = [...scene.querySelectorAll(".magic-transform-room")];
    let room = 0;
    let timer = 0;

    // The flyer's own spot in the HTML, which the moves are measured from
    const home = { x: 400, y: 112 };
    const start = { x: 326, y: 112 };
    const unit = () => scene.clientWidth / 634;

    scene.querySelectorAll(".magic-transform-bit").forEach((bit) => bit.remove());
    rooms.forEach((box) => box.classList.remove("is-landed"));
    flyer.style.opacity = 0;

    const at = (x, y, turn, size = 1) => ({
      translate: `${((x - home.x) * unit()).toFixed(1)}px ${((y - home.y) * unit()).toFixed(1)}px`,
      rotate: `${turn}deg`,
      scale: size,
    });

    const send = () => {
      const box = rooms[room];
      const end = { x: 496, y: box.offsetTop / unit() + 6 };
      const mid = { x: (start.x + end.x) / 2, y: Math.min(start.y, end.y) - 26 };

      flyer.animate(
        [
          { ...at(start.x, start.y, 0, 0.6), opacity: 0 },
          { ...at(start.x + 14, start.y - 4, -6), opacity: 1, offset: 0.15 },
          { ...at(mid.x, mid.y, -12), opacity: 1 },
          { ...at(end.x, end.y, 0, 0.875), opacity: 1, offset: 0.92 },
          { ...at(end.x, end.y, 0, 0.875), opacity: 0 },
        ],
        { duration: SETTINGS.flight, easing: "cubic-bezier(0.45, 0, 0.25, 1)", fill: "forwards" },
      );

      // Bits shed along the way
      for (let i = 0; i < SETTINGS.bits; i += 1) {
        const t = 0.2 + i * 0.12;
        const x = (1 - t) ** 2 * start.x + 2 * (1 - t) * t * mid.x + t * t * end.x;
        const y = (1 - t) ** 2 * start.y + 2 * (1 - t) * t * mid.y + t * t * end.y + 6;
        const bit = document.createElement("span");
        bit.className = "magic-transform-bit";
        bit.style.left = `${(x * unit()).toFixed(1)}px`;
        bit.style.top = `${(y * unit()).toFixed(1)}px`;
        scene.append(bit);
        bit
          .animate(
            [
              { opacity: 0, transform: "none" },
              { opacity: 0.9, offset: 0.2 },
              { opacity: 0, transform: `translate(${-6 - i * 2}px, ${4 + (i % 2) * 6}px) scale(0.4)` },
            ],
            { duration: 700, delay: t * SETTINGS.flight, fill: "both", easing: "ease-out" },
          )
          .finished.then(() => bit.remove());
      }

      setTimeout(() => {
        box.classList.add("is-landed");
        setTimeout(() => box.classList.remove("is-landed"), 500);
      }, SETTINGS.flight * 0.92);

      room = (room + 1) % rooms.length;
    };

    new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        if (timer) return;
        send();
        timer = setInterval(send, SETTINGS.every);
      } else {
        clearInterval(timer);
        timer = 0;
      }
    }).observe(scene);
  });
})();
