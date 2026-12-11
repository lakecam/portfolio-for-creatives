/* ----------------------------------------------------------------
   Lumat Foundations
   ----------------------------------------------------------------
   On phones the design system tabs become a dropdown. Picking an
   option clicks the matching tab, so Bouncy Tabs still does the
   switching, and the dropdown follows when a tab changes.

   Related files:
     • CSS: styles/lumat-foundations.css
     • JS: js/bouncy-tabs.js
---------------------------------------------------------------- */

(() => {
  const select = document.querySelector("[data-foundations-select]");
  if (!select) return;
  const tabs = [...select.closest(".bouncy-tabs").querySelectorAll("[data-bouncy-tabs-button]")];

  select.addEventListener("change", () => tabs[select.selectedIndex]?.click());
  tabs.forEach((tab, i) => tab.addEventListener("click", () => (select.selectedIndex = i)));
})();
