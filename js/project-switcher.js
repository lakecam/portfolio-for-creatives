/* ----------------------------------------------------------------
   Project Switcher
   ----------------------------------------------------------------
   The pill at the bottom of each case study. Hovering an arrow (or
   tabbing to it) shows a preview of that project above the pill.

   The pill only shows once the project details at the top have
   scrolled clear of it, so it never sits on them, and it hides
   again over the footer. Over dark sections it turns dark too.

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

  function openPreview(which) {
    clearTimeout(closeTimer);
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

  // Esc closes the card, left and right arrow keys follow the links
  switcher.addEventListener("keydown", (event) => {
    if (event.key === "Escape") closePreview();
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

    const footer = document.querySelector(".site-footer");
    const overFooter = footer && footer.getBoundingClientRect().top < window.innerHeight - 40;

    const shown = clearOfDetails && !overFooter;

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
    if (!shown) closePreview();
  }

  window.addEventListener("scroll", update, { passive: true });
  window.addEventListener("resize", update);
  update();
}
