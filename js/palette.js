/* ----------------------------------------------------------------
   Palette
   ----------------------------------------------------------------
   Clicking a swatch copies its hex code, and the code on the swatch
   reads "Copied" for a moment so you know it worked.

   Related files:
     • CSS: styles/palette.css
---------------------------------------------------------------- */

(() => {
  document.querySelectorAll("[data-palette-hex]").forEach((swatch) => {
    const code = swatch.querySelector("code");
    const hex = swatch.dataset.paletteHex;
    let timer = 0;

    swatch.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(hex);
      } catch {
        return;
      }
      code.textContent = "Copied";
      clearTimeout(timer);
      timer = setTimeout(() => (code.textContent = hex), 1200);
    });
  });
})();
