/* ----------------------------------------------------------------
   Screen Steps
   ----------------------------------------------------------------
   On desktop, a set of screens shows as one large screen with its
   steps in a row underneath, each a name and a short line with a bar
   above it. When the screen comes into view the steps play through
   once: the current step's bar fills for as long as its scene runs,
   then the next one takes over. Clicking (or Enter on) a step goes
   straight to it and stops the play-through, so the reader leads
   from there. It pauses while off screen, and with reduced motion it
   never plays by itself.

   Phones and tablets keep the story players and cards as they are.

   To use: the same markup as Sticky Screens (a .sticky-screens list
   of captions and screens), with data-steps-time giving each step's
   length in seconds, e.g. data-steps-time="5,5,7".

   Related files:
     • CSS: styles/screen-steps.css
     • JS: js/app-stage.js (listens for "screenchange")
---------------------------------------------------------------- */

(() => {
  const desktop = window.matchMedia("(min-width: 992px)");
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  document.querySelectorAll(".sticky-screens[data-steps-time]").forEach((list) => {
    const story = list.classList.contains("story-player");
    const steps = [...list.querySelectorAll(story ? ".story-player-caption" : "figcaption")];
    const screens = [...list.querySelectorAll(story ? ".story-player-slide" : ".monty-screen-frame, .lumat-screen-frame")];
    if (!steps.length || steps.length !== screens.length) return;
    const seconds = list.dataset.stepsTime.split(",").map(Number);
    list.style.setProperty("--steps", steps.length);

    // A bar above each step
    const bars = steps.map((step) => {
      const bar = document.createElement("span");
      bar.className = "screen-steps-bar";
      bar.setAttribute("aria-hidden", "true");
      bar.append(document.createElement("i"));
      step.prepend(bar);
      return bar.firstChild;
    });

    let current = -1;
    let run = null; // The current bar's fill
    let auto = false; // Playing through by itself
    let done = false; // Played through once, or the reader took over

    // The steps are buttons only on desktop
    const layout = () => {
      steps.forEach((step) => {
        if (desktop.matches) {
          step.setAttribute("role", "button");
          step.tabIndex = 0;
        } else {
          step.removeAttribute("role");
          step.removeAttribute("tabindex");
          step.removeAttribute("aria-current");
        }
      });
    };
    layout();
    desktop.addEventListener("change", layout);

    const go = (index) => {
      if (index !== current) {
        current = index;
        steps.forEach((step, i) => {
          step.classList.toggle("is-current", i === index);
          if (desktop.matches && i === index) step.setAttribute("aria-current", "step");
          else step.removeAttribute("aria-current");
        });
        screens.forEach((screen, i) => {
          screen.classList.toggle("is-current", i === index);
          if (story) screen.toggleAttribute("aria-hidden", i !== index);
        });
        list.dispatchEvent(new CustomEvent("screenchange", { detail: { index } }));
      }
      if (run) run.cancel();
      bars.forEach((bar, i) => (bar.style.transform = i === index && reduced ? "scaleX(1)" : "scaleX(0)"));
      if (reduced) return;
      // The bar fills for as long as the step's scene plays
      run = bars[index].animate([{ transform: "scaleX(0)" }, { transform: "scaleX(1)" }], {
        duration: (seconds[index] || 6) * 1000,
        easing: "linear",
        fill: "forwards",
      });
      run.onfinish = () => {
        if (!auto) return;
        if (index < steps.length - 1) go(index + 1);
        else {
          auto = false;
          done = true;
        }
      };
    };

    // The reader takes over from the first click or key
    steps.forEach((step, i) => {
      step.addEventListener("click", () => {
        if (!desktop.matches) return;
        auto = false;
        done = true;
        go(i);
      });
      step.addEventListener("keydown", (event) => {
        if (!desktop.matches) return;
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          step.click();
        } else if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
          event.preventDefault();
          steps[(i + (event.key === "ArrowRight" ? 1 : -1) + steps.length) % steps.length].focus();
        }
      });
    });

    // Waits on the first step, bar empty, until it comes into view
    go(0);
    if (run) run.cancel();
    run = null;

    // Plays through once it's mostly in view, and pauses while it's away.
    // Coming back before it has finished starts it again from the top
    let away = true;
    new IntersectionObserver(
      (entries) => {
        if (!desktop.matches || reduced) return;
        const seen = entries[0].isIntersecting;
        if (seen && away) {
          away = false;
          if (!done) {
            auto = true;
            current = -1; // So the first scene starts over too
            go(0);
          } else if (run) run.play();
        } else if (!seen && !away) {
          away = true;
          if (run) run.pause();
        }
      },
      { threshold: 0.5 }
    ).observe(story ? list.querySelector(".monty-screen-frame, .lumat-screen-frame") : list);
  });
})();
