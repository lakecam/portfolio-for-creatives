/* ----------------------------------------------------------------
   Section Rail
   ----------------------------------------------------------------
   Preview Rail by beUI (beui.dev), fitted to this site.
   MIT License, Copyright (c) 2026 Saurabh Chauhan.

   A short tick for each section on the right edge of a case study.
   The tick for the section being read is longest, in the project's
   colour, and its neighbours step down around it. Hovering a tick
   (or tabbing to it) shows the section's name beside it; clicking
   goes there. Only shows on screens wide enough to leave room for
   it, and hides over the footer like the project switcher.

   Related files:
     • CSS: styles/section-rail.css
---------------------------------------------------------------- */

const rail = document.querySelector(".section-rail");

if (rail) {
  const list = rail.querySelector("ol");
  const label = rail.querySelector(".section-rail-label");
  // A run of sections under the same eyebrow (Spriig's two 3D design
  // sections) gets one entry, pointing at the first of them
  const sections = [...document.querySelectorAll("main section")]
    .filter((section) => section.querySelector(".eyebrow"))
    .filter((section, i, all) => {
      const name = (s) => s.querySelector(".eyebrow").textContent.trim().toLowerCase();
      return i === 0 || name(section) !== name(all[i - 1]);
    });
  const sizes = [1, 0.68, 0.44]; // The lit tick, then one and two away from it
  let current = -1;
  let shown = -1; // The tick whose name is showing
  let pinned = -1; // A tap shows the name first and goes there on the second

  // Section names read in title case here, whatever case the eyebrow uses
  const small = ["a", "an", "and", "as", "at", "by", "for", "from", "in", "of", "on", "or", "the", "to"];
  // Words already capitalised inside, like 3D or UX, keep their capitals
  const titleCase = (text) =>
    text
      .split(" ")
      .map((word, i) => {
        if (/[A-Z]/.test(word.slice(1))) return word;
        const lower = word.toLowerCase();
        return i > 0 && small.includes(lower) ? lower : lower.charAt(0).toUpperCase() + lower.slice(1);
      })
      .join(" ");

  const links = sections.map((section) => {
    const eyebrow = section.querySelector(".eyebrow").textContent.trim();
    const name = titleCase(eyebrow);
    if (!section.id) {
      // Two sections can share an eyebrow apart (Lumat's design system),
      // so the later one gets a number to keep its own id
      const base = eyebrow.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
      let id = base;
      for (let n = 2; document.getElementById(id); n++) id = `${base}-${n}`;
      section.id = id;
    }
    const item = document.createElement("li");
    const link = document.createElement("a");
    link.href = "#" + section.id;
    link.setAttribute("aria-label", name);
    link.dataset.name = name;
    link.innerHTML = '<span class="section-rail-tick" aria-hidden="true"></span>';
    item.append(link);
    list.append(item);
    return link;
  });

  // ================================================= //
  // Ticks                                             //
  // ================================================= //

  function draw() {
    const lit = shown > -1 ? shown : current;
    links.forEach((link, i) => {
      const away = lit === -1 ? Infinity : Math.abs(i - lit);
      link.style.setProperty("--tick", sizes[away] ?? 0.25);
      link.classList.toggle("is-lit", i === lit);
    });

    if (shown > -1) {
      label.textContent = links[shown].dataset.name;
      label.style.translate = `0 ${links[shown].offsetTop + links[shown].offsetHeight / 2}px`;
    }
    rail.classList.toggle("is-showing", shown > -1);
  }

  function show(i) {
    shown = i;
    draw();
  }

  links.forEach((link, i) => {
    link.addEventListener("pointerenter", (event) => {
      if (event.pointerType === "mouse") show(i);
    });
    link.addEventListener("focus", () => {
      if (link.matches(":focus-visible")) show(i);
    });
    link.addEventListener("pointerdown", (event) => {
      link.tapped = event.pointerType !== "mouse";
    });
    link.addEventListener("click", (event) => {
      if (link.tapped && pinned !== i) {
        event.preventDefault();
        pinned = i;
        show(i);
        return;
      }
      pinned = -1;
      show(-1);
    });
  });

  list.addEventListener("pointerleave", (event) => {
    if (event.pointerType === "mouse") show(-1);
  });

  rail.addEventListener("focusout", (event) => {
    if (!rail.contains(event.relatedTarget)) {
      pinned = -1;
      show(-1);
    }
  });

  document.addEventListener("pointerdown", (event) => {
    if (pinned > -1 && !rail.contains(event.target)) {
      pinned = -1;
      show(-1);
    }
  });

  // ================================================= //
  // Where the reader is                               //
  // ================================================= //

  // Same check as the project switcher: the first solid background
  // under the middle of the rail, and how bright it is
  function isDarkUnder() {
    const box = list.getBoundingClientRect();
    const under = document
      .elementsFromPoint(box.left + box.width / 2, box.top + box.height / 2)
      .find((el) => !rail.contains(el));

    for (let el = under; el; el = el.parentElement) {
      const match = getComputedStyle(el).backgroundColor.match(/[\d.]+/g);
      if (!match) continue;
      const [r, g, b, a = 1] = match.map(Number);
      if (a < 0.5) continue;
      return 0.2126 * r + 0.7152 * g + 0.0722 * b < 128;
    }
    return false;
  }

  function update() {
    const line = window.innerHeight * 0.45;
    current = -1;
    sections.forEach((section, i) => {
      if (section.getBoundingClientRect().top < line) current = i;
    });
    links.forEach((link, i) => {
      if (i === current) link.setAttribute("aria-current", "location");
      else link.removeAttribute("aria-current");
    });

    const footer = document.querySelector(".site-footer");
    const overFooter = footer && footer.getBoundingClientRect().top < window.innerHeight - 40;
    const visible = current > -1 && !overFooter;
    rail.classList.toggle("is-shown", visible);
    rail.inert = !visible;
    if (visible) rail.classList.toggle("is-on-dark", isDarkUnder());

    draw();
  }

  window.addEventListener("scroll", update, { passive: true });
  window.addEventListener("resize", update);
  update();
}
