/* ----------------------------------------------------------------
   UI Sounds
   ----------------------------------------------------------------
   Quiet sounds for the moments that matter: copying the phone or
   email, switching tabs, opening menus, moving between case
   studies, picking up and dropping the photos on About, and the
   die being thrown and landing. Nothing plays until the visitor
   first clicks or presses a key, and the round button in the
   corner turns sound off (and remembers it). About page only.

   Sounds: UI SFX by Romain Simon (uisfx.com), "zen" pack.
   Code MIT, sounds CC0.

   Related files:
     • CSS: styles/ui-sounds.css
---------------------------------------------------------------- */

import { createUISFX } from "https://cdn.jsdelivr.net/npm/uisfx@0.4.0/+esm";

const ui = createUISFX({ pack: "zen", volume: 0.6, preferences: { key: "lakecam:sound" } });
let unlocked = false;

const play = (cue, options) => {
  if (unlocked) ui.play(cue, options);
};

// Browsers only allow sound after the visitor does something
const unlock = () => {
  if (unlocked) return;
  unlocked = true;
  ui.unlock();
};
document.addEventListener("pointerdown", unlock, { capture: true });
document.addEventListener("keydown", unlock, { capture: true });

// The on/off button
const icons = {
  on: '<path fill="currentColor" d="M3 7.5h2.5L9.5 4v12l-4-3.5H3a1 1 0 0 1-1-1v-3a1 1 0 0 1 1-1Z"/><path fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" d="M12.5 7.3a4 4 0 0 1 0 5.4M14.8 5.2a7 7 0 0 1 0 9.6"/>',
  off: '<path fill="currentColor" d="M3 7.5h2.5L9.5 4v12l-4-3.5H3a1 1 0 0 1-1-1v-3a1 1 0 0 1 1-1Z"/><path fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" d="M13 8l4 4M17 8l-4 4"/>',
};

const toggle = document.querySelector(".sound-toggle");
const face = toggle.querySelector(".button-045__inner");

const showState = () => {
  const on = ui.isEnabled();
  toggle.setAttribute("aria-pressed", String(on));
  face.innerHTML = `<svg viewBox="0 0 20 20" aria-hidden="true" focusable="false">${on ? icons.on : icons.off}</svg>`;
};

toggle.addEventListener("click", () => {
  if (ui.isEnabled()) {
    ui.stopAll();
    ui.setEnabled(false);
  } else {
    ui.setEnabled(true);
    play("toggle-on");
  }
  showState();
});
showState();
toggle.hidden = false;

// Clicks: tabs, menus and moving between pages
document.addEventListener("click", (event) => {
  const target = event.target.closest("a, button");
  if (!target || target === toggle) return;

  if (target.matches(".bouncy-tabs-button, .nav-link-primary, .section-rail a, .project-switcher-sections a")) {
    play("select");
  } else if (target.matches(".project-switcher-arrow")) {
    play(target.dataset.preview === "prev" ? "back" : "forward");
  } else if (target.matches(".work-menu-link")) {
    play("forward");
  } else if (target.hasAttribute("aria-expanded")) {
    // Menus flip aria-expanded as they open, so check once they have
    setTimeout(() => play(target.getAttribute("aria-expanded") === "true" ? "open" : "close"));
  }
});

// Copying the phone number or email, once the copy has worked
document.querySelectorAll("[data-copy-contact]").forEach((button) => {
  new MutationObserver(() => {
    if (button.getAttribute("data-copy-contact-state") === "copied") play("copy");
  }).observe(button, { attributes: true, attributeFilter: ["data-copy-contact-state"] });
});

// Picking up and dropping the photos and objects on About
document.querySelectorAll(".about-float").forEach((item) => {
  item.addEventListener("pointerdown", (event) => {
    if (event.button === 0) play("drag-start", { volume: 0.5 });
  });
  item.addEventListener("pointerup", () => {
    // A thrown die makes its own sounds (below), so wait a tick to see
    setTimeout(() => {
      if (!item.hasAttribute("data-rolling")) play("drop", { volume: 0.5 });
    });
  });
});

// The die: thrown, then landing on its side
document.addEventListener("dice-thrown", () => play("swipe"));
document.addEventListener("dice-landed", () => play("drop"));
