/* ----------------------------------------------------------------
   Monty Foundations
   ----------------------------------------------------------------
   On phones the design system tabs become a dropdown, as on Lumat.
   Picking an option clicks the matching tab, so Bouncy Tabs still
   does the switching, and the dropdown follows when a tab changes.

   Related files:
     • CSS: styles/monty-foundations.css
     • JS: js/bouncy-tabs.js
---------------------------------------------------------------- */

(() => {
  const select = document.querySelector("[data-monty-foundations-select]");
  if (!select) return;
  const tabs = [...select.closest(".bouncy-tabs").querySelectorAll("[data-bouncy-tabs-button]")];

  select.addEventListener("change", () => tabs[select.selectedIndex]?.click());
  tabs.forEach((tab, i) => tab.addEventListener("click", () => (select.selectedIndex = i)));
})();
