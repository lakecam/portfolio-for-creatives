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
        list.held = 0;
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
      if (tops[0] > hold) list.held = 0; // Back above the scene, so the line starts fresh

      // A live scene (App Stage) says how long its step plays. The page
      // and the line keep scrolling, but the screen moves on one step at
      // a time, and only once the step before has finished
      if (story && shown > -1 && current > shown) {
        const wait = (list.busyUntil || 0) - performance.now();
        if (wait > 0) {
          clearTimeout(later);
          later = setTimeout(pick, wait + 20);
          return;
        }
        current = shown + 1;
        clearTimeout(later);
        later = setTimeout(pick, 20); // Checks again for the step after
      }
      show(current);
    };
    whileNear(list, pick);

    // While a live scene's step plays, the page waits just before the
    // next caption would take over (or, on the last step, before the
    // screen would scroll away), so no step is skipped
    if (story) {
      const stage = list.querySelector(".story-player-stage");
      const wouldLeave = (distance) => {
        if (!desktop.matches || distance <= 0 || !(list.busyUntil > performance.now())) return false;
        const box = list.getBoundingClientRect();
        if (box.top >= 0) return false;
        const next = captions[shown + 1];
        if (next) return next.getBoundingClientRect().top - distance <= hold + 1;
        return box.bottom - distance < stage.getBoundingClientRect().bottom + 1;
      };
      // While it waits, the scroll still runs the yellow line on down
      const holdBack = (event, distance) => {
        event.preventDefault();
        list.held = (list.held || 0) + distance;
        list.dispatchEvent(new CustomEvent("held", { bubbles: true }));
      };
      window.addEventListener(
        "wheel",
        (event) => {
          if (wouldLeave(event.deltaY)) holdBack(event, event.deltaY);
        },
        { passive: false }
      );
      const keys = { ArrowDown: 40, PageDown: 0.9, " ": 0.9, End: 1e6 }; // Roughly how far each key scrolls
      window.addEventListener("keydown", (event) => {
        if (!(event.key in keys) || event.shiftKey || event.target.closest("input, textarea, select, [contenteditable]")) return;
        const step = keys[event.key];
        const distance = step > 1 ? step : step * window.innerHeight;
        if (wouldLeave(distance)) holdBack(event, Math.min(distance, 400));
      });
    }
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

    const lists = [...section.querySelectorAll(".story-player.sticky-screens")];
    let ticking = false;
    let dotAt = 0; // How far down its row each caption's dot sits

    // Fills down to the hold line, where the current caption's words sit
    const fill = () => {
      if (!height) return;
      const sectionTop = section.getBoundingClientRect().top;
      const headingTops = headings.map((heading) => heading.getBoundingClientRect().top);
      // Within each step, the yellow's tip runs down the screen as you
      // scroll while the screen holds, until the next step's heading
      // comes up to meet it. On a live scene it also keeps pace with the
      // demo: it can't run ahead of the step that's playing
      let tip = hold;
      const at0 = headingTops.findLastIndex((headingTop) => headingTop <= hold);
      if (at0 > -1) {
        const next = headings[at0 + 1];
        const fromY = at(headings[at0].parentElement).y;
        const toY = next ? at(next.parentElement).y : top + height;
        const scene = lists.find((list) => at(list).y > fromY && at(list).y < toY);
        // Scrolling done while a live scene waits at its end still counts
        const held = scene ? scene.held || 0 : 0;
        const passed = Math.min(1, Math.max(0, (hold - (sectionTop + fromY) + held) / Math.max(1, toY - fromY)));
        if (scene && scene.shown > -1) {
          // From the playing step's dot to the next one (or the next
          // heading's), as far as both the scroll and the demo have got
          const steps = [...scene.querySelectorAll(".story-player-caption")];
          const dot = (i) => (steps[i] ? at(steps[i]).y + dotAt : next ? at(next.parentElement).y + next.offsetHeight / 2 : top + height);
          const a = dot(scene.shown);
          const b = dot(scene.shown + 1);
          const scrolled = (hold - (sectionTop + a) + held) / Math.max(1, b - a);
          const now = performance.now();
          const played = scene.busyUntil > now ? (now - scene.stepFrom) / Math.max(1, scene.busyUntil - scene.stepFrom) : 1;
          if (played < 1 && !ticking) {
            ticking = true;
            requestAnimationFrame(() => {
              ticking = false;
              fill();
            });
          }
          tip = sectionTop + a + Math.min(1, Math.max(0, Math.min(scrolled, played))) * (b - a);
        } else {
          const floor = next ? headingTops[at0 + 1] + next.offsetHeight / 2 : sectionTop + top + height;
          tip = Math.max(hold, Math.min(floor, hold + passed * (window.innerHeight * 0.85 - hold)));
        }
      }
      const reached = tip - (sectionTop + top);
      line.style.setProperty("--fill", Math.min(1, Math.max(0, reached / height)).toFixed(4));
      line.style.setProperty("--cut", `${Math.max(0, clear - (sectionTop + top)).toFixed(1)}px`);
      headings.forEach((heading, i) => heading.classList.toggle("is-reached", headingTops[i] <= hold));
    };

    section.addEventListener("held", fill);
    whileNear(section, fill);
    new ResizeObserver(place).observe(section);
    desktop.addEventListener("change", place);
  });
})();
