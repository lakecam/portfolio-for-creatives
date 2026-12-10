/* ----------------------------------------------------------------
   Keycaps
   ----------------------------------------------------------------
   Keycaps (React Bits Pro), ported to plain JS so it works without
   React.

   Keyboard keys on a small plate that press down on a spring. The
   shortcut plays every few seconds while it's on screen, and the
   same keys on a real keyboard press it too. Click a key to press
   it. When every key is down, the .keycaps-target in the same
   figure gives a little pulse.

   Reduced motion turns off the playing and the spring.

   To use: a .keycaps holding one .keycap per key, each with
   data-key set to the key it answers to (Alt, " " for Space).
   Inside each key: span.keycap-shadow, then span.keycap-body with
   span.keycap-top holding the legend.

   Related files:
     • CSS: styles/keycaps.css
---------------------------------------------------------------- */

(() => {
  const SETTINGS = {
    every: 3200, // Time between plays, in ms
    stagger: 120, // Second key goes down this long after the first
    hold: 320, // How long the keys stay down
    hover: -0.12, // A key lifts a touch under the pointer
  };

  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Keys on an app stage are pressed by the stage itself
  document.querySelectorAll(".keycaps:not(.keycaps-on-stage)").forEach((plate) => {
    const keys = [...plate.querySelectorAll(".keycap")];
    const figure = plate.closest("figure") || plate.parentElement;
    const target = figure.querySelector(".keycaps-target");

    // Spring state for each key: where it is, how fast, where it's going
    const state = keys.map(() => ({ p: 0, v: 0, goal: 0, held: false, hover: false }));
    let frame = 0;
    let last = 0;
    let visible = false;
    let timer = 0;

    const draw = () => {
      keys.forEach((key, i) => key.style.setProperty("--press", state[i].p.toFixed(3)));
    };

    const tick = (time) => {
      frame = 0;
      const dt = Math.min(0.05, last ? (time - last) / 1000 : 1 / 60);
      last = time;
      let moving = false;

      state.forEach((s) => {
        const goal = s.held ? 1 : s.hover && s.goal < 0.5 ? SETTINGS.hover : s.goal;
        let left = dt;
        while (left > 0) {
          const h = Math.min(left, 1 / 240);
          const pressing = goal > s.p;
          const k = pressing ? 2600 : 900; // Quick on the way down, springy on the way up
          const c = 2 * Math.sqrt(k) * (pressing ? 0.9 : 0.42);
          s.v += (k * (goal - s.p) - c * s.v) * h;
          s.p += s.v * h;
          left -= h;
        }
        if (Math.abs(goal - s.p) > 0.002 || Math.abs(s.v) > 0.02) moving = true;
      });

      draw();
      if (moving) frame = requestAnimationFrame(tick);
    };

    const wake = () => {
      if (reduced) {
        state.forEach((s) => (s.p = s.held || s.goal > 0.5 ? 1 : 0));
        draw();
        return;
      }
      if (frame) return;
      last = 0;
      frame = requestAnimationFrame(tick);
    };

    const pulse = () => {
      if (!target || !state.every((s) => s.held || s.goal > 0.5)) return;
      target.classList.remove("is-pulsing");
      void target.offsetWidth; // Restart the animation
      target.classList.add("is-pulsing");
    };

    const set = (i, down) => {
      if (!state[i]) return;
      state[i].goal = down ? 1 : 0;
      if (down) pulse();
      wake();
    };

    // Plays the whole shortcut once
    const play = () => {
      keys.forEach((key, i) => setTimeout(() => set(i, true), i * SETTINGS.stagger));
      setTimeout(() => keys.forEach((key, i) => set(i, false)), (keys.length - 1) * SETTINGS.stagger + SETTINGS.hold);
    };

    const start = () => {
      if (reduced || timer) return;
      play();
      timer = setInterval(play, SETTINGS.every);
    };
    const stop = () => {
      clearInterval(timer);
      timer = 0;
    };

    // Pointer: hover lifts, pressing holds the key down
    keys.forEach((key, i) => {
      key.addEventListener("pointerenter", () => {
        state[i].hover = true;
        wake();
      });
      key.addEventListener("pointerleave", () => {
        state[i].hover = false;
        wake();
      });
      key.addEventListener("pointerdown", (event) => {
        event.preventDefault();
        state[i].held = true;
        pulse();
        wake();
      });
    });
    const release = () => {
      state.forEach((s) => (s.held = false));
      wake();
    };
    document.addEventListener("pointerup", release);
    document.addEventListener("pointercancel", release);

    // Real keyboard, only while the keys are on screen
    const find = (event) => keys.findIndex((key) => key.dataset.key === (event.key === "Alt" ? "Alt" : event.code === "Space" ? " " : event.key));
    document.addEventListener("keydown", (event) => {
      if (!visible || event.repeat) return;
      const i = find(event);
      if (i < 0) return;
      stop();
      set(i, true);
    });
    document.addEventListener("keyup", (event) => {
      const i = find(event);
      if (i >= 0) set(i, false);
    });

    // Only play while it's on screen
    new IntersectionObserver((entries) => {
      visible = entries.some((entry) => entry.isIntersecting);
      if (visible) start();
      else stop();
    }).observe(plate);
  });
})();
