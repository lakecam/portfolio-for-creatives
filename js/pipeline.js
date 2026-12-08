/* ----------------------------------------------------------------
   Pipeline
   ----------------------------------------------------------------
   Pipeline (React Bits Pro), ported to plain JS so it works without
   React.

   Runs through the steps one at a time while the list is on screen.
   A light circles the running step and runs across its note, then
   the step gets a tick and the wire fills down to the next one.
   After the last step it rests, fades back and starts again.

   Without JS, or with reduced motion, the steps keep the states
   written in the HTML.

   To use: an ol.pipeline with one li.pipeline-step per step, each
   holding a .pipeline-beam, .pipeline-icon, .pipeline-label and
   .pipeline-note, and a data-state of idle, running or done.

   Related files:
     • CSS: styles/pipeline.css
---------------------------------------------------------------- */

(() => {
  const SETTINGS = {
    run: 1100, // How long each step runs, in ms
    wire: 420, // Time for the wire to fill
    rest: 2200, // Pause once every step is done
    fade: 600, // Fade back before the next run
  };

  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  document.querySelectorAll(".pipeline").forEach((list) => {
    const steps = [...list.querySelectorAll(".pipeline-step")];
    let visible = false;
    let running = false;
    let timer = 0;

    const wait = (ms) =>
      new Promise((done) => {
        timer = setTimeout(done, ms);
      });

    // Fills the wire above a step from 0 to 1
    const fill = (step) =>
      new Promise((done) => {
        const start = performance.now();
        const frame = (now) => {
          const t = Math.min(1, (now - start) / SETTINGS.wire);
          step.style.setProperty("--fill", (1 - (1 - t) ** 3).toFixed(3));
          if (t < 1) requestAnimationFrame(frame);
          else done();
        };
        requestAnimationFrame(frame);
      });

    const reset = () => {
      steps.forEach((step) => {
        step.dataset.state = "idle";
        step.style.setProperty("--fill", 0);
      });
    };

    const loop = async () => {
      running = true;
      list.classList.add("is-running");
      while (visible) {
        reset();
        list.classList.remove("is-resetting");
        await wait(360);
        for (let i = 0; i < steps.length && visible; i += 1) {
          if (i > 0) await fill(steps[i]);
          steps[i].dataset.state = "running";
          await wait(SETTINGS.run * (0.86 + 0.07 * (i % 4)));
          steps[i].dataset.state = "done";
        }
        await wait(SETTINGS.rest);
        list.classList.add("is-resetting");
        await wait(SETTINGS.fade);
      }
      running = false;
    };

    new IntersectionObserver((entries) => {
      visible = entries.some((entry) => entry.isIntersecting);
      if (visible && !running) loop();
      if (!visible) clearTimeout(timer);
    }).observe(list);
  });
})();
