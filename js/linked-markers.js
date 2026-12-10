/* ----------------------------------------------------------------
   Linked Markers
   ----------------------------------------------------------------
   In each Poba decision, note 1 goes with marker 1 on the phone,
   note 2 with marker 2, and so on. Pointing at either one lights
   both. On touch screens a tap lights them until the next tap.

   Related files:
     • CSS: styles/linked-markers.css
---------------------------------------------------------------- */

(() => {
  document.querySelectorAll(".poba-decision").forEach((section) => {
    const notes = [...section.querySelectorAll(".poba-annotations li")];
    const markers = [...section.querySelectorAll(".poba-marker")];
    if (!notes.length || !markers.length) return;

    const light = (index) => {
      notes.forEach((note, i) => note.classList.toggle("is-lit", i === index));
      markers.forEach((marker, i) => marker.classList.toggle("is-lit", i === index));
    };

    [notes, markers].forEach((group) => {
      group.forEach((item, i) => {
        item.addEventListener("pointerenter", (event) => {
          if (event.pointerType === "mouse") light(i);
        });
        item.addEventListener("pointerleave", (event) => {
          if (event.pointerType === "mouse") light(-1);
        });
        item.addEventListener("pointerup", (event) => {
          if (event.pointerType !== "mouse") light(item.classList.contains("is-lit") ? -1 : i);
        });
      });
    });
  });
})();
