/* ----------------------------------------------------------------
   Decision Scenes
   ----------------------------------------------------------------
   Plays the three small scenes beside the Inbox card on the Monty
   page, using Motion (motion.dev) timelines:

     • Four stages: each stage lights up in turn, Execute stays out
     • Search: the query types itself, then the matching files light
       up one by one while the filename stays grey
     • Views: Group pulls its captures into columns and Feed lines
       them up, then both let go and sort again

   Each scene loops while it's on screen and pauses when it leaves.
   Without JS, or with reduced motion, each scene shows its
   finished state from the HTML.

   Related files:
     • CSS: styles/decision-scenes.css
---------------------------------------------------------------- */

(() => {
  if (!window.Motion) return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const { animate, inView, stagger } = window.Motion;

  const YELLOW = "#fffd63";
  const pop = { type: "spring", visualDuration: 0.4, bounce: 0.4 };
  const settle = { type: "spring", visualDuration: 0.7, bounce: 0.2 };

  // Builds a paused timeline and plays it only while the scene is in view
  const loop = (scene, sequence) => {
    const timeline = animate(sequence, { repeat: Infinity, autoplay: false });
    inView(scene, () => {
      timeline.play();
      return () => timeline.pause();
    }, { amount: 0.5 });
  };

  document.querySelectorAll(".decision-stages").forEach((scene) => {
    const stages = [...scene.querySelectorAll(".stage-bar span")];
    const step = 1.4;
    const sequence = [];

    stages.forEach((stage, i) => {
      const before = stages[(i + stages.length - 1) % stages.length];
      sequence.push(
        [before, { backgroundColor: "#ffffff" }, { duration: 0.3, at: i * step }],
        [stage, { backgroundColor: YELLOW }, { duration: 0.3, at: i * step }],
        [stage, { scale: [0.92, 1] }, { ...pop, at: i * step }]
      );
    });
    // Hold the last stage before starting over
    sequence.push([stages[stages.length - 1], { opacity: 1 }, { duration: 1.1 }]);

    loop(scene, sequence);
  });

  document.querySelectorAll(".decision-search").forEach((scene) => {
    const query = scene.querySelector("[data-query]");
    const text = query.dataset.query;
    const matches = scene.querySelectorAll(".search-dots .is-match");
    const type = (count) => {
      query.textContent = text.slice(0, Math.round(count));
    };

    loop(scene, [
      [type, [0, text.length], { duration: 0.9, ease: "linear" }],
      [
        matches,
        { backgroundColor: YELLOW, scale: [0.5, 1] },
        { backgroundColor: { duration: 0.25 }, scale: pop, delay: stagger(0.09), at: "+0.2" },
      ],
      [matches, { opacity: 1 }, { duration: 1.8 }],
      [matches, { backgroundColor: "#e4e4e7" }, { duration: 0.35 }],
      [type, [text.length, 0], { duration: 0.35, ease: "linear", at: "<" }],
      [matches, { opacity: 1 }, { duration: 0.5 }],
    ]);
  });

  document.querySelectorAll(".decision-views").forEach((scene) => {
    const squares = [...scene.querySelectorAll(".view-cols i")];
    const rows = scene.querySelectorAll(".view-feed li");
    const unit = () => scene.clientWidth / 634;
    // Where each square sits before Group sorts it, on the 634 grid
    const spread = [
      [9, 11], [-7, -8], [11, -10], [-10, 13],
      [8, -12], [-12, 7], [-9, -6], [-15, -11],
    ];
    const scatter = (square, i, at, transition) => [
      square,
      { x: spread[i][0] * unit(), y: spread[i][1] * unit() },
      { ...transition, at },
    ];
    const sequence = [];

    squares.forEach((square, i) => sequence.push(scatter(square, i, 0, { duration: 0 })));
    sequence.push([rows, { opacity: 0, y: 10 * unit() }, { duration: 0, at: 0 }]);

    // Group sorts, then Feed lines up
    squares.forEach((square, i) => {
      sequence.push([square, { x: 0, y: 0 }, { ...settle, at: 0.3 + i * 0.05 }]);
    });
    sequence.push([rows, { opacity: 1, y: 0 }, { ...settle, delay: stagger(0.12), at: 0.6 }]);

    // Hold, then let go
    squares.forEach((square, i) => {
      sequence.push(scatter(square, i, 3.6, { duration: 0.5, ease: "easeInOut" }));
    });
    sequence.push([rows, { opacity: 0, y: 10 * unit() }, { duration: 0.4, at: 3.6 }]);
    sequence.push([rows, { opacity: 0 }, { duration: 0.4 }]);

    loop(scene, sequence);
  });
})();
