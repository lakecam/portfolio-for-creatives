/* ----------------------------------------------------------------
   Story Player
   ----------------------------------------------------------------
   Story Player (React Bits Pro), ported to plain JS so it works
   without React.

   Plays a few screens one after another. A bar for each fills
   across the top, the caption underneath changes with the screen,
   and each new screen comes in out of a blur.

   Tap the right side for the next screen and the left side for the
   one before, swipe, use the arrows or the arrow keys. Holding down
   pauses it, and so does the pause button. It only plays while it's
   on screen. Reduced motion stops it playing on its own and swaps
   the blur for a cut.

   To use: a figure.story-player holding a .story-player-stage with
   one .story-player-slide per screen, a .story-player-progress with
   a span and i per screen, and a figcaption with one
   .story-player-caption per screen and a .story-player-pause.

   Related files:
     • CSS: styles/story-player.css
---------------------------------------------------------------- */

(() => {
  const SETTINGS = {
    duration: 5000, // How long each screen shows, in ms
    change: 520, // Length of the blur between screens
    hold: 260, // Holding this long pauses instead of moving on
  };

  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  document.querySelectorAll(".story-player").forEach((player) => {
    const stage = player.querySelector(".story-player-stage");
    const slides = [...player.querySelectorAll(".story-player-slide")];
    const bars = [...player.querySelectorAll(".story-player-progress i")];
    const captions = [...player.querySelectorAll(".story-player-caption")];
    const pauseButton = player.querySelector(".story-player-pause");

    let current = 0;
    let elapsed = 0;
    let last = 0;
    let frame = 0;
    let visible = false;
    // On desktop a sticky-screens player is moved by scrolling instead
    const scrolled = player.classList.contains("sticky-screens") ? window.matchMedia("(min-width: 992px)") : null;
    let paused = reduced || Boolean(scrolled && scrolled.matches);
    let held = false;
    // A player can ask for longer screens, e.g. data-story-duration="6000"
    const duration = Number(player.dataset.storyDuration) || SETTINGS.duration;
    slides.forEach((slide, i) => (slide.inert = i !== current));

    // A screen can carry a short clip (shown instead of its picture on
    // smaller screens); only the current one plays, from the start
    const clips = slides.map((slide) => slide.querySelector("video"));
    const runClip = () => {
      clips.forEach((clip, i) => {
        if (!clip) return;
        if (i === current && visible && !paused && getComputedStyle(clip).display !== "none") clip.play().catch(() => {});
        else clip.pause();
      });
    };

    const fill = () => {
      bars.forEach((bar, i) => {
        const amount = i < current ? 1 : i === current ? elapsed / duration : 0;
        bar.style.transform = `scaleX(${Math.min(1, amount).toFixed(4)})`;
      });
    };

    const show = (index) => {
      if (scrolled && scrolled.matches) return;
      const next = (index + slides.length) % slides.length;
      if (next === current) return;
      const from = slides[current];
      const to = slides[next];
      from.classList.remove("is-current");
      to.classList.add("is-current");
      from.setAttribute("aria-hidden", "true");
      to.removeAttribute("aria-hidden");
      from.inert = true; // Hidden slides drop out of the tab order
      to.inert = false;
      captions.forEach((caption, i) => (caption.hidden = i !== next));
      if (!reduced) {
        const timing = { duration: SETTINGS.change, easing: "cubic-bezier(0.22, 1, 0.36, 1)" };
        to.animate([{ opacity: 0, filter: "blur(14px)", transform: "scale(1.06)" }, { opacity: 1, filter: "blur(0)", transform: "scale(1)" }], timing);
        from.animate([{ opacity: 1, filter: "blur(0)" }, { opacity: 0, filter: "blur(10px)" }], timing);
      }
      current = next;
      elapsed = 0;
      if (clips[current]) clips[current].currentTime = 0;
      runClip();
      fill();
    };

    const tick = (time) => {
      frame = 0;
      if (!last) last = time;
      if (!paused && !held) elapsed += Math.min(250, time - last);
      last = time;
      if (elapsed >= duration) show(current + 1);
      fill();
      if (visible && !paused) frame = requestAnimationFrame(tick);
    };

    const play = () => {
      if (frame || !visible || paused) return;
      last = 0;
      frame = requestAnimationFrame(tick);
    };

    const setPaused = (value) => {
      paused = value;
      player.classList.toggle("is-paused", paused);
      pauseButton.setAttribute("aria-label", paused ? "Play" : "Pause");
      if (paused) {
        cancelAnimationFrame(frame);
        frame = 0;
      } else play();
      runClip();
    };

    // Tap, hold and swipe on the screen
    let downAt = 0;
    let downX = 0;
    let downY = 0;
    stage.addEventListener("pointerdown", (event) => {
      if (event.target.closest("button")) return;
      downAt = performance.now();
      downX = event.clientX;
      downY = event.clientY;
      held = true;
    });
    stage.addEventListener("pointerup", (event) => {
      if (!held) return;
      held = false;
      const dx = event.clientX - downX;
      const dy = event.clientY - downY;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) {
        show(current + (dx < 0 ? 1 : -1));
      } else if (performance.now() - downAt < SETTINGS.hold) {
        const box = stage.getBoundingClientRect();
        show(current + (event.clientX - box.left < box.width / 3 ? -1 : 1));
      }
    });
    stage.addEventListener("pointercancel", () => (held = false));
    stage.addEventListener("pointerleave", () => (held = false));
    stage.addEventListener("contextmenu", (event) => event.preventDefault());

    player.querySelector(".story-player-arrow.is-prev").addEventListener("click", () => show(current - 1));
    player.querySelector(".story-player-arrow.is-next").addEventListener("click", () => show(current + 1));
    pauseButton.addEventListener("click", () => setPaused(!paused));

    stage.addEventListener("keydown", (event) => {
      if (event.key === "ArrowRight") show(current + 1);
      else if (event.key === "ArrowLeft") show(current - 1);
      else if (event.key === " ") setPaused(!paused);
      else return;
      event.preventDefault();
    });

    setPaused(paused);
    fill();
    if (scrolled) scrolled.addEventListener("change", () => setPaused(reduced || scrolled.matches));

    new IntersectionObserver((entries) => {
      visible = entries.some((entry) => entry.isIntersecting);
      if (visible) play();
      runClip();
    }).observe(stage);
  });
})();
