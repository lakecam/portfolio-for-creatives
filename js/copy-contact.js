/* ----------------------------------------------------------------
   Copy Contact
   ----------------------------------------------------------------
   Copy Email to Clipboard Button (Osmo Supply), fitted to this site.

   Clicking (or Enter/Space) copies the button's data-copy-contact
   value and rolls the label to "Copied". Moving away or tabbing
   off resets it to the number or address.

   Related files:
     • CSS: styles/copy-contact.css
---------------------------------------------------------------- */

function initCopyContact() {
  document.querySelectorAll("[data-copy-contact]").forEach((button) => {
    const value = button.getAttribute("data-copy-contact");
    const label = button.getAttribute("aria-label");

    const reset = () => {
      button.removeAttribute("data-copy-contact-state");
      button.setAttribute("aria-label", label);
    };

    button.addEventListener("click", () => {
      navigator.clipboard.writeText(value).then(() => {
        button.setAttribute("data-copy-contact-state", "copied");
        button.setAttribute("aria-label", `Copied ${value}`);
      });
    });
    button.addEventListener("mouseleave", reset);
    button.addEventListener("blur", reset);
  });
}

document.addEventListener("DOMContentLoaded", () => {
  initCopyContact();
});
