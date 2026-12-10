/* ----------------------------------------------------------------
   Toast
   ----------------------------------------------------------------
   Based on the toast in Notifications 2 (React Bits Pro), written in
   plain JS so it works without React, and drawn as a glass pill to
   match the round contact buttons.

   Any button with data-copy copies that text and shows a toast at
   the bottom of the screen saying so. The toast goes after a few
   seconds, waits while the pointer is over it, and can be closed
   with its x. Screen readers hear it through the live region.

   To use: <button data-copy="text to copy" data-toast="Title">,
   and a <div class="toast-region" aria-live="polite"> on the page.

   Related files:
     • CSS: styles/toast.css
---------------------------------------------------------------- */

(() => {
  const SETTINGS = {
    time: 4000, // How long a toast stays up, in ms
  };

  const region = document.querySelector(".toast-region");
  if (!region) return;

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const checkIcon =
    '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="8" cy="8" r="6.5" /><path d="M5.5 8.25 7.25 10l3.25-3.75" /></svg>';
  const alertIcon =
    '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><circle cx="8" cy="8" r="6.5" /><path d="M8 5v3.5M8 11h.01" /></svg>';
  const closeIcon =
    '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><path d="M4.5 4.5l7 7M11.5 4.5l-7 7" /></svg>';

  const hide = (toast) => {
    if (!toast.isConnected || toast.classList.contains("is-leaving")) return;
    toast.classList.add("is-leaving");
    setTimeout(() => toast.remove(), 120);
  };

  const showToast = (title, text, failed = false, from = null) => {
    // One at a time: a new toast replaces the last
    region.querySelectorAll(".toast").forEach((old) => old.remove());

    const toast = document.createElement("div");
    toast.className = failed ? "toast toast-failed" : "toast";
    toast.style.setProperty("--toast-time", `${SETTINGS.time}ms`);
    toast.innerHTML = `
      <span class="toast-icon">${failed ? alertIcon : checkIcon}</span>
      <div class="toast-message">
        <p class="toast-title"></p>
        <p class="toast-text"></p>
      </div>
      <button class="toast-close" type="button" aria-label="Dismiss">${closeIcon}</button>
      <span class="toast-drain" aria-hidden="true"></span>`;
    toast.querySelector(".toast-title").textContent = title;
    toast.querySelector(".toast-text").textContent = text;
    toast.querySelector(".toast-close").addEventListener("click", () => hide(toast));

    region.append(toast);

    // Grows out of the button that was pressed, then springs into place
    if (from && !reduceMotion) {
      const a = from.getBoundingClientRect();
      const b = toast.getBoundingClientRect();
      toast.style.setProperty("--toast-from-x", `${a.left + a.width / 2 - (b.left + b.width / 2)}px`);
      toast.style.setProperty("--toast-from-y", `${a.top + a.height / 2 - (b.top + b.height / 2)}px`);
      // Jump to the button first, without a transition
      toast.style.transition = "none";
      toast.classList.add("toast-from-button");
      toast.getBoundingClientRect();
      toast.style.transition = "";
    }
    // Reading the size makes the browser place it before it starts moving
    toast.getBoundingClientRect();
    toast.classList.add("is-shown");

    // The line along the bottom times it, so hovering holds it.
    // With reduced motion there's no line, so a plain timer does it.
    if (reduceMotion) {
      setTimeout(() => hide(toast), SETTINGS.time);
    } else {
      toast.querySelector(".toast-drain").addEventListener("animationend", () => hide(toast));
    }
  };

  // Older browsers without the clipboard API copy through a hidden field
  const copyText = async (text) => {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      const field = document.createElement("textarea");
      field.value = text;
      field.setAttribute("readonly", "");
      field.style.position = "fixed";
      field.style.opacity = "0";
      document.body.append(field);
      field.select();
      const copied = document.execCommand("copy");
      field.remove();
      return copied;
    }
  };

  // Other scripts can show one too, e.g. the die on About saying what it rolled:
  // document.dispatchEvent(new CustomEvent("show-toast", { detail: { title, text, from } }))
  document.addEventListener("show-toast", ({ detail }) => {
    showToast(detail.title, detail.text || "", false, detail.from || null);
  });

  document.querySelectorAll("[data-copy]").forEach((button) => {
    button.addEventListener("click", async () => {
      const text = button.dataset.copy;
      const copied = await copyText(text);
      if (copied) showToast(button.dataset.toast || "Copied", text, false, button);
      else showToast("Couldn’t copy", text, true, button);
    });
  });
})();
