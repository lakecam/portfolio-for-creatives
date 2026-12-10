/* ----------------------------------------------------------------
   Sticky Screens
   ----------------------------------------------------------------
   On desktop, each caption's words hold beside the top of the
   screen until the next caption scrolls up and takes over, and that
   caption's screen comes in. Earlier screens are marked as past. On
   a story player it only takes over on desktop, where the player's
   own controls and autoplay are switched off.

   Where a section has several of these (Monty's Capture, Retrieve
   and Distill), one line runs through all of them, filling as you
   go, and each step heading holds at the top until the next step's
   heading takes its place.

   The CSS only does anything with this on desktop, so phones and
   tablets keep the plain cards.

   Related files:
     • CSS: styles/sticky-screens.css
---------------------------------------------------------------- */

(() => {
  const desktop = window.matchMedia("(min-width: 992px)");

  // Where the words hold, read from the CSS so the two never disagree.
  // It only changes with the window's size, so it's read then, not per frame
  const holdAt = (el) => {
    const text = el && el.querySelector(".sticky-screens-text");
    return text ? parseFloat(getComputedStyle(text).top) || 0 : 0;
  };

  // Runs fn on scroll, once a frame, and only while el is near the screen
  const whileNear = (el, fn) => {
    let near = false;
    let ticking = false;
    const frame = () => {
      ticking = false;
      fn();
    };
    window.addEventListener(
      "scroll",
      () => {
        if (near && !ticking) {
          ticking = true;
          requestAnimationFrame(frame);
        }
      },
      { passive: true }
    );
    new IntersectionObserver(
      (entries) => {
        near = entries[0].isIntersecting;
        if (near) fn();
      },
      { rootMargin: "100% 0px" }
    ).observe(el);
  };

  // On desktop each caption's words get a wrapper that can hold in place;
  // phones keep the markup exactly as it's written
  const wrap = (caption) => {
    if (caption.querySelector(":scope > .sticky-screens-text")) return;
    const text = document.createElement("span");
    text.className = "sticky-screens-text";
    text.append(...caption.childNodes);
    caption.append(text);
  };
  const unwrap = (caption) => {
    const text = caption.querySelector(":scope > .sticky-screens-text");
    if (text) text.replaceWith(...text.childNodes);
  };

  document.querySelectorAll(".sticky-screens").forEach((list) => {
    const story = list.classList.contains("story-player");
    const captions = [...list.querySelectorAll(story ? ".story-player-caption" : "figcaption")];
    const screens = [...list.querySelectorAll(story ? ".story-player-slide" : ".monty-screen-frame, .lumat-screen-frame, .spriig-screen-frame")];
    if (!captions.length || captions.length !== screens.length) return;

    const layout = () => captions.forEach(desktop.matches ? wrap : unwrap);
    layout();
    desktop.addEventListener("change", layout);

    let shown = -1;
    const show = (index) => {
      if (index !== shown) {
        shown = index;
        list.shown = index;
        list.dispatchEvent(new CustomEvent("screenchange", { detail: { index } }));
      }
      captions.forEach((caption, i) => {
        caption.classList.toggle("is-current", i === index);
        caption.classList.toggle("is-past", i < index);
      });
      screens.forEach((screen, i) => {
        screen.classList.toggle("is-current", i === index);
        screen.classList.toggle("is-past", i < index);
        if (story) screen.toggleAttribute("aria-hidden", i !== index);
      });
    };

    // Later screens stack on top of earlier ones
    screens.forEach((screen, i) => (screen.style.zIndex = i + 1));

    let hold = holdAt(list);
    const measure = () => (hold = holdAt(list));
    window.addEventListener("resize", measure);
    desktop.addEventListener("change", measure);

    // A caption takes over once the top of its row reaches the hold line.
    // Every position is read first and every change made after, so the
    // page is only laid out once a frame
    let later = 0;
    const pick = () => {
      if (story && !desktop.matches) return;
      const tops = captions.map((caption) => caption.getBoundingClientRect().top);
      let current = 0;
      tops.forEach((top, i) => {
        if (top <= hold + 1) current = i;
      });
      // A caption lights up once its row reaches the hold line
      captions.forEach((caption, i) => caption.classList.toggle("is-reached", tops[i] < hold));

      show(current);
    };
    whileNear(list, pick);

  });

  // One line through every set of captions in a section
  document.querySelectorAll("section:has(.sticky-screens)").forEach((section) => {
    const captions = [...section.querySelectorAll(".section-container.sticky-screens figcaption, .story-player.sticky-screens .story-player-caption")];
    if (!captions.length) return;
    const line = document.createElement("span");
    line.className = "sticky-screens-line";
    line.setAttribute("aria-hidden", "true");
    section.classList.add("has-sticky-line");
    section.append(line);

    let headings = [];
    let top = 0;
    let hold = 0;
    let height = 0;

    // Where an element sits in the section's own layout. Rows and the
    // blocks holding each heading don't stick, so these stay put
    const at = (el) => {
      let x = 0;
      let y = 0;
      for (let node = el; node && node !== section; node = node.offsetParent) {
        x += node.offsetLeft;
        y += node.offsetTop;
      }
      return { x, y, height: el.offsetHeight };
    };

    const place = () => {
      headings.forEach((heading) => heading.style.removeProperty("--to-line"));
      if (!desktop.matches) return;
      hold = holdAt(section) + 10;
      const first = at(captions[0]);
      const last = at(captions[captions.length - 1]);
      const end = last.y + last.height;
      // The step headings along the line, from just above the first caption
      headings = [...section.querySelectorAll(".h3-step")].filter((heading) => {
        const box = at(heading.parentElement);
        return heading.offsetHeight > 0 && box.y > first.y - 120 && box.y < end;
      });
      // Each heading moves over to line up with the caption words, with its dot on the line
      headings.forEach((heading) => {
        heading.style.setProperty("--to-line", `${first.x - at(heading.parentElement).x}px`);
        // Its background strip only covers the captions, never the screen beside them
        heading.style.setProperty("--strip", `${captions[0].offsetWidth}px`);
        // A heading in its own block holds by that block, so the block
        // needs to know how far down inside it the heading sits
        const block = heading.closest(".section-container");
        if (!block.querySelector(".sticky-screens")) block.style.setProperty("--head-offset", `${at(heading.parentElement).y - at(block).y}px`);
      });
      const start = headings.length ? at(headings[0].parentElement).y + headings[0].offsetHeight / 2 : first.y;
      top = Math.min(first.y, start);
      height = end - top;
      line.style.top = `${top}px`;
      line.style.left = `${first.x}px`;
      line.style.height = `${height}px`;
      dotAt = parseFloat(getComputedStyle(captions[0]).paddingTop) + 10;
      fill();
    };

    // The line stops at the top edge of the held screen, so it never
    // runs on up the page past it
    const frame = section.querySelector(".monty-screen-frame, .lumat-screen-frame, .spriig-screen-frame, .story-player-stage");
    let clear = 0;
    const measureEdge = () => (clear = frame ? parseFloat(getComputedStyle(frame).top) || 0 : 0);
    measureEdge();
    window.addEventListener("resize", measureEdge);

    const lists = [...section.querySelectorAll(".sticky-screens")];
    let dotAt = 0; // How far down its row each caption's dot sits

    // Fills down to the hold line, where the current caption's words sit
    const fill = () => {
      if (!height) return;
      const sectionTop = section.getBoundingClientRect().top;
      const headingTops = headings.map((heading) => heading.getBoundingClientRect().top);
      // Within each step, the yellow's tip runs down the screen as you
      // scroll while the screen holds, until the next step's heading
      // comes up to meet it
      let tip = hold;
      const at0 = headingTops.findLastIndex((headingTop) => headingTop <= hold);
      // Lumat and Spriig have no step headings, so their line sets off
      // once the first caption reaches the hold line
      if (at0 > -1 || (!headings.length && captions[0].getBoundingClientRect().top + dotAt <= hold)) {
        const next = headings[at0 + 1];
        // Where the next heading's dot (or the end of the line) is on screen,
        // read from the layout so a heading still sliding in doesn't move it
        const floor = sectionTop + (next ? at(next.parentElement).y + next.offsetHeight / 2 : top + height);
        const scene = lists.find((list) => list.getBoundingClientRect().bottom > hold);
        if (scene && scene.shown > -1) {
          // From the current step's dot to the next one (or the next heading's)
          const steps = [...scene.querySelectorAll(scene.classList.contains("story-player") ? ".story-player-caption" : "figcaption")];
          // Where each dot is on screen now: the caption rows scroll, only their words hold
          const dot = (i) => (steps[i] ? steps[i].getBoundingClientRect().top + dotAt : floor);
          const a = dot(scene.shown);
          const b = dot(scene.shown + 1);
          // The tip runs as fast again as the page, so it always moves down the
          // screen and meets the next dot halfway. On rows so long that halfway
          // is off screen (Spriig's), it slows to meet the dot low down instead
          const half = hold + (b - a) / 2;
          const meet = half < window.innerHeight ? half : window.innerHeight * 0.85;
          const pace = (meet - hold) / Math.max(1, b - a + hold - meet);
          tip = a > hold ? a : Math.min(b, hold + (hold - a) * pace);
        } else {
          const fromY = headings[at0] ? at(headings[at0].parentElement).y : top;
          const toY = next ? at(next.parentElement).y : top + height;
          const passed = Math.min(1, Math.max(0, (hold - (sectionTop + fromY)) / Math.max(1, toY - fromY)));
          tip = Math.max(hold, Math.min(floor, hold + passed * (window.innerHeight * 0.85 - hold)));
        }
      }
      const reached = tip - (sectionTop + top);
      line.style.setProperty("--fill", Math.min(1, Math.max(0, reached / height)).toFixed(4));
      line.style.setProperty("--cut", `${Math.max(0, clear - (sectionTop + top)).toFixed(1)}px`);
      headings.forEach((heading, i) => heading.classList.toggle("is-reached", headingTops[i] <= hold));
    };

    whileNear(section, fill);
    new ResizeObserver(place).observe(section);
    desktop.addEventListener("change", place);
  });
})();
