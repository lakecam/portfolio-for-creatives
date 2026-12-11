/* ----------------------------------------------------------------
   Flip Book
   ----------------------------------------------------------------
   An open book of decisions: the rejected idea on the left page,
   the chosen one on the right. Clicking the right page, the Next
   button or swiping turns the page; the left page or Previous turns
   it back. The caption above and the page dots follow along.

   Each leaf's front is a spread's right page and its back is the
   next spread's left page, the way a real zine is put together.

   To use: a .flip-book with .flip-book-caption items, a
   .flip-book-book holding .flip-book-leaf items, and the controls.

   Related files:
     • CSS: styles/flip-book.css
---------------------------------------------------------------- */

(() => {
  document.querySelectorAll("[data-flip-book]").forEach((book) => {
    const page = book.querySelector(".flip-book-page");
    const leaves = [...book.querySelectorAll(".flip-book-leaf")];
    const captions = [...book.querySelectorAll(".flip-book-caption")];
    const dots = [...book.querySelectorAll(".flip-book-pager i")];
    const count = book.querySelector(".flip-book-count");
    const prev = book.querySelector(".flip-book-button.is-prev");
    const next = book.querySelector(".flip-book-button.is-next");
    const inks = (book.dataset.inks || "").split(",");
    const last = captions.length - 1;
    let spread = 0;

    function show() {
      leaves.forEach((leaf, i) => {
        const turned = i < spread;
        leaf.classList.toggle("is-turned", turned);
        leaf.classList.toggle("is-near", i === spread || i === spread - 1);
        // Unturned leaves stack first on top, turned ones last on top
        leaf.style.zIndex = turned ? 10 + i : 10 + leaves.length - i;
      });
      // Hidden faces drop out on their own; the first page sits under every turned leaf
      page.toggleAttribute("aria-hidden", spread > 0);
      captions.forEach((caption, i) => caption.classList.toggle("is-current", i === spread));
      dots.forEach((dot, i) => dot.classList.toggle("is-current", i === spread));
      if (count) count.textContent = `${spread + 1} / ${last + 1}`;
      if (inks[spread]) book.style.setProperty("--flip-ink", inks[spread]);
      prev.disabled = spread === 0;
      next.textContent = spread === last ? "Back to start ↺" : "Next page →";
      next.setAttribute("aria-label", spread === last ? "Back to start" : "Next page");
      book.toggleAttribute("data-last", spread === last);
    }

    function go(step) {
      if (step > 0 && spread === last) spread = 0;
      else spread = Math.min(last, Math.max(0, spread + step));
      show();
    }

    next.addEventListener("click", () => go(1));
    prev.addEventListener("click", () => go(-1));
    leaves.forEach((leaf, i) => {
      leaf.addEventListener("click", () => {
        if (i === spread && spread < last) go(1);
        else if (i === spread - 1) go(-1);
      });
    });

    // Swipe: sideways on the open book, upwards on the phone zine
    const area = book.querySelector(".flip-book-book");
    let startX = 0;
    let startY = 0;
    area.addEventListener("pointerdown", (event) => {
      startX = event.clientX;
      startY = event.clientY;
    });
    area.addEventListener("pointerup", (event) => {
      const dx = event.clientX - startX;
      const dy = event.clientY - startY;
      const phone = window.matchMedia("(max-width: 767px)").matches;
      const move = phone ? dy : dx;
      if (Math.abs(move) > 40) go(move < 0 ? 1 : -1);
    });

    book.addEventListener("keydown", (event) => {
      if (event.key === "ArrowRight") go(1);
      if (event.key === "ArrowLeft") go(-1);
    });

    show();
  });
})();
