/* ----------------------------------------------------------------
   Persona Deck
   ----------------------------------------------------------------
   Turns a row of persona cards into a deck on phones. The top card
   follows a sideways drag; let go past 80px and it flies off and
   goes to the back. The dots under the deck pick a card directly.
   Swiping is a shortcut only: every card can be reached with the
   dots and read by screen readers.

   Related files:
     • CSS: styles/persona-deck.css
---------------------------------------------------------------- */

(() => {
  const SETTINGS = {
    throwAt: 80, // How far to drag (px) before the card flies off
  };

  const phone = window.matchMedia("(max-width: 37.5rem)");

  document.querySelectorAll(".persona-deck").forEach((deck) => {
    const cards = [...deck.querySelectorAll(":scope > .section-item")];
    if (cards.length < 2) return;

    let top = 0;
    const dots = document.createElement("div");
    dots.className = "persona-deck-dots";
    cards.forEach((card, i) => {
      const dot = document.createElement("button");
      dot.type = "button";
      dot.setAttribute("aria-label", `Show profile ${i + 1} of ${cards.length}`);
      dot.addEventListener("click", () => show(i));
      dots.append(dot);
    });
    deck.append(dots);

    const show = (index) => {
      top = (index + cards.length) % cards.length;
      cards.forEach((card, i) => {
        card.classList.toggle("is-top", i === top);
        card.style.transform = "";
      });
      [...dots.children].forEach((dot, i) => dot.setAttribute("aria-current", i === top ? "true" : "false"));
    };

    const update = () => {
      deck.classList.toggle("is-deck", phone.matches);
      show(top);
    };
    phone.addEventListener("change", update);
    update();

    // Dragging the top card
    let startX = 0;
    let dragX = 0;
    let dragging = false;

    deck.addEventListener("pointerdown", (event) => {
      const card = cards[top];
      if (!phone.matches || !card.contains(event.target)) return;
      dragging = true;
      startX = event.clientX;
      dragX = 0;
      card.classList.add("is-dragging");
      card.setPointerCapture(event.pointerId);
    });

    deck.addEventListener("pointermove", (event) => {
      if (!dragging) return;
      dragX = event.clientX - startX;
      cards[top].style.transform = `translateX(${dragX}px) rotate(${dragX / 20}deg)`;
    });

    const letGo = () => {
      if (!dragging) return;
      dragging = false;
      const card = cards[top];
      card.classList.remove("is-dragging");
      if (Math.abs(dragX) < SETTINGS.throwAt) {
        card.style.transform = "";
        return;
      }
      const away = dragX > 0 ? 1 : -1;
      card.style.transform = `translateX(${away * 120}%) rotate(${away * 12}deg)`;
      setTimeout(() => show(top + 1), 300);
    };
    deck.addEventListener("pointerup", letGo);
    deck.addEventListener("pointercancel", letGo);
  });
})();
