/* ----------------------------------------------------------------
   Project Switcher
   ----------------------------------------------------------------
   The pill at the bottom of each case study. Hovering an arrow (or
   tabbing to it) shows a preview of that project above the pill.
   Hovering the project name (or tapping it) lists the sections of
   the page instead, with the one being read marked.

   The pill only shows once the project details at the top have
   scrolled clear of it, so it never sits on them, and it hides
   again over the laptop screens. When the footer comes up it rides
   up with it and stays just above it, so the next project is still
   there at the end of the page. Over dark sections it turns dark too.

   Related files:
     • CSS: styles/project-switcher.css
---------------------------------------------------------------- */

const switcher = document.querySelector(".project-switcher");

if (switcher) {
  const blur = document.querySelector(".project-switcher-blur");
  const bar = switcher.querySelector(".project-switcher-bar");
  const arrows = switcher.querySelectorAll(".project-switcher-arrow");
  const details = document.querySelectorAll(".project-page aside .project-description");
  const canHover = window.matchMedia("(hover: hover) and (pointer: fine)");
  const gap = 16; // Space to keep between the details and the pill (px)
  let closeTimer;

  // ================================================= //
  // Preview card                                      //
  // ================================================= //

  // The preview belongs to the arrows, so hovering one closes the
  // sections list straight away instead of waiting behind it
  function openPreview(which) {
    clearTimeout(closeTimer);
    if (switcher.classList.contains("is-listing")) closeList();
    switcher.dataset.preview = which;
    switcher.classList.add("is-open");
  }

  function closePreview() {
    switcher.classList.remove("is-open");
  }

  arrows.forEach((arrow) => {
    const which = arrow.dataset.preview;

    arrow.addEventListener("pointerenter", () => {
      if (canHover.matches) openPreview(which);
    });

    // The preview belongs to the arrow, so leaving it closes the card
    arrow.addEventListener("pointerleave", () => {
      if (!arrow.matches(":focus-visible")) closeTimer = setTimeout(closePreview, 120);
    });

    arrow.addEventListener("focus", () => {
      if (arrow.matches(":focus-visible")) openPreview(which);
    });

    arrow.addEventListener("blur", () => {
      closeTimer = setTimeout(closePreview, 120);
    });
  });

  // ================================================= //
  // Sections list                                     //
  // ================================================= //

  // Built from the eyebrow at the top of each section
  const nameButton = switcher.querySelector(".project-switcher-name");
  const list = switcher.querySelector(".project-switcher-sections");
  // A run of sections under the same eyebrow (Spriig's two 3D design
  // sections) gets one entry, pointing at the first of them
  const sections = [...document.querySelectorAll("main section")]
    .filter((section) => section.querySelector(".eyebrow"))
    .filter((section, i, all) => {
      const name = (s) => s.querySelector(".eyebrow").textContent.trim().toLowerCase();
      return i === 0 || name(section) !== name(all[i - 1]);
    });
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
    const label = titleCase(eyebrow);
    if (!section.id) {
      // A second section under the same eyebrow gets a number, so ids stay unique
      const base = eyebrow.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
      let id = base;
      for (let n = 2; document.getElementById(id); n++) id = `${base}-${n}`;
      section.id = id;
    }
    const item = document.createElement("li");
    const link = document.createElement("a");
    link.href = "#" + section.id;
    link.textContent = label;
    item.append(link);
    list.append(item);
    return link;
  });

  // On wide screens the section rail does this job instead
  const railShows = window.matchMedia("(min-width: 1280px)");
  const hasRail = Boolean(document.querySelector(".section-rail"));

  function useRail() {
    nameButton.disabled = hasRail && railShows.matches;
  }
  railShows.addEventListener("change", useRail);
  useRail();

  let listTimer;

  function openList() {
    if (nameButton.disabled) return;
    clearTimeout(listTimer);
    closePreview();
    switcher.classList.add("is-listing");
    nameButton.setAttribute("aria-expanded", "true");
  }

  function closeList() {
    clearTimeout(listTimer);
    switcher.classList.remove("is-listing");
    nameButton.setAttribute("aria-expanded", "false");
  }

  const isListing = () => switcher.classList.contains("is-listing");

  // The section whose top has passed the middle of the screen
  function markCurrent() {
    let current = -1;
    sections.forEach((section, i) => {
      if (section.getBoundingClientRect().top < window.innerHeight * 0.45) current = i;
    });
    links.forEach((link, i) => {
      if (i === current) link.setAttribute("aria-current", "location");
      else link.removeAttribute("aria-current");
    });
  }

  nameButton.addEventListener("click", () => {
    if (canHover.matches) openList();
    else if (isListing()) closeList();
    else openList();
  });

  // The list stays open while the pointer is on the name or the list
  [nameButton, list].forEach((el) => {
    el.addEventListener("pointerenter", () => {
      if (canHover.matches) openList();
    });
    el.addEventListener("pointerleave", () => {
      if (canHover.matches) listTimer = setTimeout(closeList, 120);
    });
  });

  links.forEach((link) => link.addEventListener("click", closeList));

  // Tapping anywhere else closes it
  document.addEventListener("click", (event) => {
    if (isListing() && !switcher.contains(event.target)) closeList();
  });

  switcher.addEventListener("focusout", (event) => {
    if (!switcher.contains(event.relatedTarget)) closeList();
  });

  // Esc closes either one, left and right arrow keys follow the links,
  // up and down move through the sections list
  switcher.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      if (isListing()) nameButton.focus();
      closeList();
      closePreview();
    }
    if (isListing() && (event.key === "ArrowDown" || event.key === "ArrowUp")) {
      event.preventDefault();
      const at = links.indexOf(document.activeElement);
      const step = event.key === "ArrowDown" ? 1 : -1;
      const next = at === -1 ? (step === 1 ? 0 : links.length - 1) : (at + step + links.length) % links.length;
      links[next].focus();
      return;
    }
    if (list.contains(event.target)) return;
    if (event.key === "ArrowLeft") arrows[0].click();
    if (event.key === "ArrowRight") arrows[1].click();
  });

  // ================================================= //
  // Light or dark, from the section under the pill    //
  // ================================================= //

  // Walks up from whatever sits under the pill to the first solid
  // background, and checks how bright it is
  function isDarkUnder() {
    const box = bar.getBoundingClientRect();
    const under = document
      .elementsFromPoint(box.left + box.width / 2, box.top + box.height / 2)
      .find((el) => !switcher.contains(el) && !(blur && blur.contains(el)));

    for (let el = under; el; el = el.parentElement) {
      const match = getComputedStyle(el).backgroundColor.match(/[\d.]+/g);
      if (!match) continue;
      const [r, g, b, a = 1] = match.map(Number);
      if (a < 0.5) continue;
      return 0.2126 * r + 0.7152 * g + 0.0722 * b < 128;
    }
    return false;
  }

  // ================================================= //
  // Show and hide while scrolling                     //
  // ================================================= //

  function update() {
    const pillTop = window.innerHeight - 28 - bar.offsetHeight; // Where the pill sits when shown
    const lastDetail = details[details.length - 1];
    const clearOfDetails = !lastDetail || lastDetail.getBoundingClientRect().bottom + gap <= pillTop;

    // Once the footer scrolls into view the pill sits on top of it instead of over it
    const footer = document.querySelector(".site-footer");
    const lift = footer ? Math.max(0, window.innerHeight - footer.getBoundingClientRect().top) : 0;
    document.documentElement.style.setProperty("--switcher-lift", lift + "px");

    // and while one of the laptop screens passes under it (desktop only)
    const overLaptop = [...document.querySelectorAll(".laptop-base")].some((base) => {
      if (!base.offsetParent) return false;
      const box = base.closest("[data-steps-time]").getBoundingClientRect();
      return box.top < window.innerHeight && box.bottom > pillTop;
    });

    const shown = clearOfDetails && !overLaptop;

    // The preview pictures only load once the pill first shows
    if (shown) {
      switcher.querySelectorAll("img[data-src]").forEach((img) => {
        img.src = img.dataset.src;
        img.removeAttribute("data-src");
      });
    }
    switcher.classList.toggle("is-shown", shown);
    if (shown) switcher.classList.toggle("is-on-dark", isDarkUnder());
    if (blur) blur.classList.toggle("is-shown", shown);

    // While hidden it can't be reached with the keyboard either
    switcher.inert = !shown;
    if (!shown) {
      closePreview();
      closeList();
    }
    markCurrent();
  }

  window.addEventListener("scroll", update, { passive: true });
  window.addEventListener("resize", update);
  update();
}
