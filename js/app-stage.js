/* ----------------------------------------------------------------
   App Stage
   ----------------------------------------------------------------
   Plays each step of a story player as a little scene (Capture and
   Retrieve on the Monty page), using Motion (motion.dev) for the
   springs and eases. Sticky Screens says which step is current;
   the stage then plays that step's moves: the cursor glides over,
   a control lights up under it, it clicks, and the screen answers.
   Going back up plays the earlier step again, so the stage always
   matches the caption.

   Distill's four screens each get a scene of their own, which plays
   when its caption is current and ends on the screen as designed.

   Each part is placed in the design's own pixels (1728 × 1117, or
   1176 × 760 for Distill) and the whole scene is scaled to the frame.

   Related files:
     • CSS: styles/app-stage.css
     • JS: js/sticky-screens.js (sends the "screenchange" event)
---------------------------------------------------------------- */

(() => {
  if (!window.Motion) return;
  const { animate } = window.Motion;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const SETTINGS = {
    glide: 1.5, // Seconds for the cursor to cross the screen
    pressEvery: 3600, // Option Space plays this often, in ms
    beat: 0.6, // The pause between one move and the next, in seconds
  };
  // A slightly negative bounce starts promptly, then settles slowly
  // with no overshoot, so each change can be followed by eye
  const spring = { type: "spring", visualDuration: 0.9, bounce: -0.3 };
  const fade = { duration: 0.6, ease: "easeOut" };
  const light = { duration: 0.45, ease: "easeOut" };

  // What every scene shares: the fit to the frame, the timers and the cursor
  const setup = (stage) => {
    const scene = stage.querySelector(".app-stage-scene");
    const list = stage.closest(".sticky-screens");
    if (!scene || !list) return null;

    // Scale the scene to the frame
    const fit = () => scene.style.setProperty("--stage-scale", stage.clientWidth / scene.offsetWidth);
    new ResizeObserver(fit).observe(stage);
    fit();

    const cursor = scene.querySelector(".app-stage-cursor");
    const tools = { list, $: (name) => scene.querySelector(name), $$: (name) => [...scene.querySelectorAll(name)], visible: false };

    // Loops only play while the stage is on screen
    new IntersectionObserver((entries) => {
      tools.visible = entries[0].isIntersecting;
      stage.classList.toggle("is-visible", tools.visible);
    }).observe(stage);

    // Every step can be cut short by the next, so timers are kept
    let timers = [];
    tools.loop = 0;
    tools.later = (seconds, fn) => timers.push(setTimeout(fn, (seconds * 1000) / tools.pace));
    tools.stop = () => {
      timers.forEach(clearTimeout);
      timers = [];
      clearInterval(tools.loop);
    };

    // Scrolling through the steps quickly plays them quickly
    tools.pace = 1;
    tools.run = (target, values, options) => {
      const run = animate(target, values, reduced ? { duration: 0 } : options);
      run.speed = tools.pace;
      return run;
    };

    // The cursor takes a slightly curved path: y starts a beat after x
    tools.moveCursor = (x, y) => {
      tools.run(cursor, { opacity: 1 }, { duration: 0.15 });
      tools.run(cursor, { x }, { duration: SETTINGS.glide, ease: [0.4, 0, 0.2, 1] });
      tools.run(cursor, { y }, { duration: SETTINGS.glide, ease: [0.4, 0, 0.2, 1], delay: 0.06 });
    };
    // macOS hides the pointer while you type
    tools.hideCursor = () => tools.run(cursor, { opacity: 0 }, { duration: 0.2 });
    // Only the pointer presses; the screen answers with its own states
    tools.click = () => {
      if (reduced) return;
      animate(cursor, { scale: [1, 0.9, 1] }, { duration: 0.4, ease: "easeInOut" });
    };

    // Plays the steps as their captions become current. Each step says
    // how long it plays, and Sticky Screens waits that long before the next
    tools.play = (steps, seconds) => {
      let current = -1;
      let lastAt = 0;
      const go = (index) => {
        if (!steps[index] || index === current) return;
        // The quicker the reader got here from the last step, the faster this one plays
        const now = performance.now();
        const before = current > -1 && lastAt ? (now - lastAt) / 1000 : Infinity;
        // Screen Steps sets its own timing, so its scenes keep their own speed
        tools.pace = list.hasAttribute("data-steps-time") ? 1 : Math.min(4, Math.max(1, (seconds[current] || 0) / before));
        lastAt = now;
        current = index;
        tools.stop();
        steps[index]();
      };
      // Start on whichever step is current already (the page may load part-way down)
      const captions = list.querySelectorAll(list.classList.contains("story-player") ? ".story-player-caption" : "figcaption");
      const start = [...captions].findIndex((c) => c.classList.contains("is-current"));
      go(Math.max(0, start));
      list.addEventListener("screenchange", (event) => go(event.detail.index));
      // The step starts over once most of the stage comes into view, so it isn't missed
      new IntersectionObserver(
        (entries) => {
          if (!entries[0].isIntersecting) return;
          const step = current;
          current = -1;
          go(step);
        },
        { threshold: 0.6 }
      ).observe(scene.parentElement);
    };
    return tools;
  };

  document.querySelectorAll('.app-stage[data-scene="capture"]').forEach((stage) => {
    const tools = setup(stage);
    if (!tools) return;
    const { $, run, later, moveCursor, click } = tools;

    const keys = $(".keycaps-on-stage");
    const keycaps = [...keys.querySelectorAll(".keycap")];
    const dim = $(".app-stage-dim");
    const menu = $(".app-stage-menu");
    const menuLit = $(".app-stage-menu-lit");
    const saved = $(".app-stage-saved");
    const glow = $(".app-stage-glow");
    const saveLit = $(".app-stage-save-lit");
    const toast = $(".app-stage-toast");

    // ⌥ goes down, then Space; both hold, then spring back up, and the
    // screen dims while they're down
    const pressed = keycaps.map(() => 0);
    const pressTo = (i, to, options) =>
      animate(pressed[i], to, {
        ...options,
        onUpdate: (value) => {
          pressed[i] = value;
          keycaps[i].style.setProperty("--press", value.toFixed(3));
        },
      });
    const pressKeys = () => {
      if (reduced || !tools.visible) return;
      keycaps.forEach((key, i) => {
        pressTo(i, 1, { duration: 0.14, delay: i * 0.2 });
        later(1, () => pressTo(i, 0, { type: "spring", stiffness: 300, damping: 28 }));
      });
      animate(dim, { opacity: [0, 0.35, 0] }, { duration: 1.8, times: [0, 0.3, 1], delay: 0.3 });
    };

    tools.play([
      // Option Space
      () => {
        run(keys, { opacity: 1, scale: 1 }, fade);
        run(menu, { opacity: 0, scale: 0.94 }, fade);
        run(menuLit, { opacity: 0 }, fade);
        run(saved, { opacity: 0, y: 16 }, fade);
        run([glow, saveLit, toast], { opacity: 0 }, fade);
        moveCursor(1150, 700);
        later(0.8, pressKeys);
        if (!reduced) tools.loop = setInterval(pressKeys, SETTINGS.pressEvery);
      },
      // Capture menu: it opens plain, Screen lights up under the cursor, then a click
      () => {
        run(keys, { opacity: 0, scale: 0.96 }, fade);
        run(menu, { opacity: 1, scale: 1 }, spring);
        run(menuLit, { opacity: reduced ? 1 : 0 }, fade);
        run(saved, { opacity: 0, y: 16 }, fade);
        run([glow, saveLit, toast], { opacity: 0 }, fade);
        moveCursor(355, 298);
        later(SETTINGS.glide - 0.1, () => run(menuLit, { opacity: 1 }, light));
        later(SETTINGS.glide + SETTINGS.beat, click);
      },
      // Saved: the panel rises, Save lights up, a click, and the toast answers
      () => {
        run(keys, { opacity: 0 }, fade);
        run(menu, { opacity: 0, scale: 0.96 }, fade);
        run(saved, { opacity: 1, y: 0 }, { ...spring, delay: 0.25 });
        run(glow, { opacity: 1 }, { duration: 0.9 });
        run(saveLit, { opacity: 0, y: 0 }, { duration: 0 }); // Back on the button after the last fade
        run(toast, { opacity: 0, y: 12 }, { duration: 0 });
        moveCursor(1565, 996);
        const at = SETTINGS.glide + 0.3;
        later(at - 0.1, () => run(saveLit, { opacity: 1 }, light));
        later(at + SETTINGS.beat, click);
        later(at + SETTINGS.beat * 2.5, () => {
          run([saved, saveLit], { opacity: 0, y: 12 }, fade);
          run(glow, { opacity: 0 }, { duration: 0.8 });
          run(toast, { opacity: 1, y: 0 }, { ...spring, delay: 0.3 });
        });
        // The hand drifts off so the toast can be read
        later(at + SETTINGS.beat * 4, () => moveCursor(1400, 820));
        if (reduced) {
          run([saved, saveLit, glow], { opacity: 0 }, { duration: 0 });
          run(toast, { opacity: 1, y: 0 }, { duration: 0 });
        }
      },
    ], [2.4, 2.6, 4.4]);
  });

  document.querySelectorAll('.app-stage[data-scene="retrieve"]').forEach((stage) => {
    const tools = setup(stage);
    if (!tools) return;
    const { $, run, later, moveCursor, click, hideCursor } = tools;

    const glow = $(".app-stage-glow");
    const bar = $(".app-stage-bar");
    const query = $(".app-stage-query");
    const typed = $(".app-stage-typed");
    const placeholder = $(".app-stage-placeholder");
    const results = $(".app-stage-results");
    const rowLit = $(".app-stage-row-lit");
    const preview = $(".app-stage-preview");
    const detail = $(".app-stage-detail");
    const actions = $(".app-stage-actions");
    const actionLit = $(".app-stage-action-lit");
    const ROW = 72; // Each result is 64px tall with an 8px gap

    const setQuery = (text) => {
      typed.textContent = text;
      placeholder.hidden = text !== "";
    };
    // A person types unevenly, so each letter waits a little differently
    const type = (text, from) => {
      let at = from;
      [...text].forEach((letter, i) => {
        at += [0.26, 0.2, 0.32][i % 3];
        later(at, () => {
          if (i === 0) hideCursor();
          setQuery(text.slice(0, i + 1));
        });
      });
      return at;
    };
    const searchShown = () => {
      run([bar, query], { opacity: 1, scale: 1 }, spring);
      run(results, { opacity: 1, y: 0 }, spring);
      run(glow, { opacity: 1, x: 0, y: 0, scaleX: 1, scaleY: 1 }, { duration: 0.9 });
      run([detail, actions], { opacity: 0, scale: 0.96 }, fade);
      run(actionLit, { opacity: 0 }, fade);
      setQuery("cal");
    };

    run([bar, query], { scale: 0.97 }, { duration: 0 });
    run(preview, { x: 24, scale: 0.96 }, { duration: 0 });

    tools.play([
      // Semantic search: a click in the bar, "cal" typed, results rise
      () => {
        run([bar, query], { opacity: 1, scale: 1 }, spring);
        run(glow, { opacity: 1, x: 0, y: 0, scaleX: 1, scaleY: 1 }, { duration: 0.9 });
        run([results, rowLit], { opacity: 0, y: 12 }, fade);
        run(preview, { opacity: 0, x: 24, y: 0, scale: 0.96 }, fade);
        run([detail, actions], { opacity: 0, scale: 0.96 }, fade);
        run(actionLit, { opacity: 0 }, fade);
        setQuery("");
        moveCursor(690, 292);
        later(SETTINGS.glide + 0.2, click);
        const done = reduced ? 0 : type("cal", SETTINGS.glide + SETTINGS.beat);
        if (reduced) setQuery("cal");
        later(done + SETTINGS.beat * 0.75, () => {
          run(results, { opacity: 1, y: 0 }, spring);
          run(rowLit, { opacity: 1, y: 0 }, { ...fade, delay: 0.4 });
        });
      },
      // Instant preview: the highlight follows the cursor down, the preview slides out
      () => {
        searchShown();
        run(rowLit, { opacity: 1 }, fade);
        moveCursor(870, 450);
        later(SETTINGS.glide * 0.75, () => {
          run(rowLit, { y: ROW }, { type: "spring", visualDuration: 0.6, bounce: -0.2 });
          run(preview, { opacity: 1, x: 0, y: 0, scale: 1 }, { ...spring, delay: 0.3 });
          run(glow, { x: 9, y: 60 }, { duration: 1.2, ease: "easeOut" });
        });
      },
      // Act on it: a click opens the capture from its preview, then Open lights up
      () => {
        searchShown();
        run(rowLit, { opacity: 1, y: ROW }, fade);
        run(preview, { opacity: 1, x: 0, y: 0, scale: 1 }, fade);
        moveCursor(870, 450);
        const at = SETTINGS.glide * 0.75;
        later(at, click);
        later(at + SETTINGS.beat, () => {
          run([bar, query, results, rowLit], { opacity: 0, scale: 0.97 }, { duration: 0.45 });
          run(preview, { opacity: 0, x: 178, y: -12, scale: 2.1 }, { duration: 0.9, ease: [0.4, 0, 0.2, 1] });
          run(detail, { opacity: 1, scale: 1 }, { ...spring, delay: 0.15 });
          run(glow, { x: -8, y: 43, scaleX: 2.32, scaleY: 1.4 }, { duration: 1.2, ease: "easeOut" });
          run(actions, { opacity: 1, scale: 1 }, { ...spring, delay: 0.55 });
        });
        later(at + SETTINGS.beat * 3, () => moveCursor(700, 810));
        later(at + SETTINGS.beat * 3 + SETTINGS.glide - 0.1, () => run(actionLit, { opacity: 1 }, light));
      },
    ], [4.2, 2.4, 4.6]);
  });

  // Distill: one scene per screen. Before its caption the scene waits at
  // its start, on its caption it plays, and after it rests on the screen
  // as designed. Each says how long it plays, so scrolling on sooner
  // plays the next one faster
  const DISTILL = ["rooms", "group", "canvas", "feed"];
  const DISTILL_SECONDS = [5.2, 5.6, 6.6, 4.4];
  const distill = (name, scene) => {
    document.querySelectorAll(`.app-stage[data-scene="${name}"]`).forEach((stage) => {
      const tools = setup(stage);
      if (!tools) return;
      const { start, play, rest } = scene(tools);
      const mine = DISTILL.indexOf(name);
      // Scrolling back up resets it once its screen has slid away
      const before = () =>
        tools.later(0.9, () => {
          start();
          tools.hideCursor();
        });
      const own = () => {
        start();
        play();
      };
      tools.play(
        DISTILL.map((_, i) => (i < mine ? before : i === mine && !reduced ? own : rest)),
        DISTILL_SECONDS
      );
    });
  };
  // The hand's fingertip sits 28px in and 18px down at Distill's size
  const pointAt = (tools, x, y) => tools.moveCursor(x - 28, y - 18);
  const instant = { duration: 0 };

  // Rooms: Inbox lights up, a click, and three captures drop into Bugroom
  distill("rooms", (tools) => {
    const { $, run, later, click, hideCursor } = tools;
    const lit = $(".app-stage-lit");
    const cards = tools.$$(".app-stage-card");
    const folder = $(".app-stage-folder");
    // From the Inbox row, up over the rooms, then down into the folder
    const FROM = { x: -300, y: 70 };
    return {
      start: () => {
        run(cards, { opacity: 0, x: FROM.x, y: FROM.y, scale: 0.9 }, instant);
        run(lit, { opacity: 0 }, instant);
        run(folder, { scale: 1 }, instant);
      },
      play: () => {
        pointAt(tools, 70, 228);
        later(1.4, () => run(lit, { opacity: 1 }, light));
        later(1.9, click);
        cards.forEach((card, i) => {
          const at = 2.3 + i * 0.45;
          later(at, () => {
            run(card, { x: [FROM.x, FROM.x / 2, 0, 0], y: [FROM.y, -30, 0, 62] }, { duration: 1.5, times: [0, 0.4, 0.75, 1], ease: "easeInOut" });
            run(card, { opacity: [0, 1, 1, 0], scale: [0.9, 1, 1, 0.92] }, { duration: 1.5, times: [0, 0.15, 0.8, 1] });
          });
          // The folder gives a little as each one lands
          later(at + 1.3, () => run(folder, { scale: [1, 1.04, 1] }, { duration: 0.45, ease: "easeOut" }));
        });
        later(3.2, () => run(lit, { opacity: 0 }, fade));
        later(3, () => pointAt(tools, 440, 270));
      },
      rest: () => {
        run(cards, { opacity: 0 }, fade);
        run(lit, { opacity: 0 }, fade);
        hideCursor();
      },
    };
  });

  // Group: the question is sent, the room gathers into its themes,
  // and Monty answers
  distill("group", (tools) => {
    const { $, run, later, click, hideCursor } = tools;
    const lit = $(".app-stage-lit");
    const ask = $(".app-stage-ask");
    const answer = $(".app-stage-answer");
    const themes = [$(".app-stage-posters"), $(".app-stage-inspo"), $(".app-stage-decor")];
    // Every theme starts in one pile in the middle of the canvas
    const PILE = [
      { x: 180, y: 140 },
      { x: 170, y: -100 },
      { x: -210, y: 0 },
    ];
    return {
      start: () => {
        run(lit, { opacity: 0 }, instant);
        run([ask, answer], { opacity: 0, y: 12 }, instant);
        themes.forEach((theme, i) => run(theme, { opacity: 0, x: PILE[i].x, y: PILE[i].y, scale: 0.55 }, instant));
      },
      play: () => {
        pointAt(tools, 1010, 694);
        later(1.4, () => run(lit, { opacity: 1 }, light));
        later(1.9, click);
        later(2.2, () => {
          run(lit, { opacity: 0 }, fade);
          run(ask, { opacity: 1, y: 0 }, spring);
          pointAt(tools, 1080, 560);
        });
        themes.forEach((theme, i) => {
          later(2.7 + i * 0.1, () => run(theme, { opacity: 1 }, fade));
          later(3.4 + i * 0.18, () => run(theme, { x: 0, y: 0, scale: 1 }, spring));
        });
        later(4.6, () => run(answer, { opacity: 1, y: 0 }, spring));
      },
      rest: () => {
        run(lit, { opacity: 0 }, fade);
        run([ask, answer, ...themes], { opacity: 1, x: 0, y: 0, scale: 1 }, fade);
        hideCursor();
      },
    };
  });

  // Canvas: captures are placed, one is dragged into place, then the pen
  // links two of them with arrows
  distill("canvas", (tools) => {
    const { $, run, later, click, moveCursor, hideCursor } = tools;
    const placed = tools.$$(".app-stage-capture");
    const desk = $(".app-stage-desk");
    const lit = $(".app-stage-lit");
    const arrows = [$(".app-stage-arrow-left"), $(".app-stage-arrow-right")];
    const words = $(".app-stage-words");
    const DRAG = { x: 170, y: 40 };
    const drag = { duration: 1.2, ease: [0.4, 0, 0.2, 1] };
    return {
      start: () => {
        run(placed, { opacity: 0, y: 10, scale: 0.92 }, instant);
        run(desk, { opacity: 0, x: DRAG.x, y: DRAG.y, scale: 1 }, instant);
        run([...arrows, words, lit], { opacity: 0, scale: 0.9 }, instant);
      },
      play: () => {
        placed.forEach((capture, i) => later(0.2 + i * 0.14, () => run(capture, { opacity: 1, y: 0, scale: 1 }, spring)));
        // The desk photo comes in under the hand and is carried over
        pointAt(tools, 827 + DRAG.x, 520 + DRAG.y);
        later(1.4, () => run(desk, { opacity: 1, scale: 1.04 }, light));
        later(1.6, click);
        later(1.9, () => {
          run(desk, { x: 0, y: 0 }, drag);
          tools.run($(".app-stage-cursor"), { x: 827 - 28, y: 520 - 18 }, drag);
        });
        later(3.1, () => run(desk, { scale: 1 }, spring));
        // The pen, then the arrows from the words to the two captures
        later(3.4, () => pointAt(tools, 628, 686));
        later(4.8, () => run(lit, { opacity: 1, scale: 1 }, light));
        later(5.1, click);
        arrows.forEach((arrow, i) => later(5.4 + i * 0.3, () => run(arrow, { opacity: 1, scale: 1 }, spring)));
        later(5.9, () => run(words, { opacity: 1, scale: 1 }, spring));
        later(6.2, () => {
          run(lit, { opacity: 0 }, fade);
          moveCursor(860, 690);
        });
      },
      rest: () => {
        run([...placed, desk, ...arrows, words], { opacity: 1, x: 0, y: 0, scale: 1 }, fade);
        run(lit, { opacity: 0 }, fade);
        hideCursor();
      },
    };
  });

  // Feed: Recent is picked, and the entries come in newest first
  distill("feed", (tools) => {
    const { $, run, later, click, moveCursor, hideCursor } = tools;
    const lit = $(".app-stage-lit");
    const entries = [[$(".app-stage-label"), $(".app-stage-tag")], $(".app-stage-entry-new"), $(".app-stage-entry-old")];
    return {
      start: () => {
        run(lit, { opacity: 0 }, instant);
        run(entries.flat(), { opacity: 0, y: 16 }, instant);
      },
      play: () => {
        pointAt(tools, 840, 374);
        later(1.4, () => run(lit, { opacity: 1 }, light));
        later(1.9, click);
        entries.forEach((entry, i) => later(2.3 + i * 0.4, () => run(entry, { opacity: 1, y: 0 }, spring)));
        later(2.8, () => {
          run(lit, { opacity: 0 }, fade);
          moveCursor(960, 540);
        });
      },
      rest: () => {
        run(lit, { opacity: 0 }, fade);
        run(entries.flat(), { opacity: 1, y: 0 }, fade);
        hideCursor();
      },
    };
  });
})();
