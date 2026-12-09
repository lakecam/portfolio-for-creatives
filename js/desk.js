/* ----------------------------------------------------------------
   Desk
   ----------------------------------------------------------------
   Makes the desk page work like a computer desktop:
     • the icons can be dragged, and open their window on click
     • dock icons grow under the cursor, like the Mac dock
     • Spotify opens a player above the dock, with no window
     • windows open, come to the front, drag by their bar and close
       (Esc closes the top one)
     • the menu bar clock and a short intro when the page loads

   Phones get a simpler version: icons sit in a grid, nothing grows
   and windows open full width.

   Related files:
     • CSS: styles/desk.css
---------------------------------------------------------------- */

const desk = document.querySelector(".desk");

if (desk) {
  const phone = window.matchMedia("(max-width: 767px)");
  const canHover = window.matchMedia("(hover: hover) and (pointer: fine)");
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const video = "https://www.youtube-nocookie.com/embed/HMCIBeTfciQ?autoplay=1&playsinline=1&rel=0";
  let topZ = 10;

  const clamp = (value, min, max) => Math.min(Math.max(value, min), Math.max(min, max));

  // ================================================= //
  // Menu bar clock                                    //
  // ================================================= //

  const clock = desk.querySelector(".desk-clock");

  function tick() {
    const now = new Date();
    const day = now.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });
    const time = now.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
    clock.textContent = `${day} ${time}`;
  }

  if (clock) {
    tick();
    setInterval(tick, 10000);
  }

  // ================================================= //
  // Windows                                           //
  // ================================================= //

  const windows = desk.querySelectorAll(".desk-window");
  const navBottom = () => document.querySelector(".hero-header .nav-branding").getBoundingClientRect().bottom + 12;
  const sizes = { app: [420, 300], finder: [600, 360], video: [720, 445] };

  function kindOf(win) {
    if (win.classList.contains("desk-window-finder")) return "finder";
    if (win.classList.contains("desk-window-video")) return "video";
    return "app";
  }

  function place(win) {
    const deskW = desk.clientWidth;
    const deskH = desk.clientHeight;
    const top = navBottom();

    // Phones: full width between the navbar and the dock
    if (phone.matches) {
      const h = deskH - top - 96;
      Object.assign(win.style, { left: "12px", top: `${top}px`, width: `${deskW - 24}px`, height: `${kindOf(win) === "video" ? Math.min(h, (deskW - 24) * 0.5625 + 36) : h}px` });
      return;
    }

    // Centred, then each new window steps down and right a little
    const [w, h] = sizes[kindOf(win)];
    const open = desk.querySelectorAll(".desk-window:not([hidden])").length;
    const step = Math.min(open * 28, 140);
    const x = clamp((deskW - w) / 2 + step, 8, deskW - w - 8);
    const y = clamp((deskH - h) / 2 - 40 + step, top, deskH - h - 110);
    Object.assign(win.style, { left: `${x}px`, top: `${y}px`, width: `${w}px`, height: `${h}px` });
  }

  function focusWindow(win) {
    win.style.zIndex = ++topZ;
  }

  function markDock() {
    desk.querySelectorAll(".desk-dock-app").forEach((app) => {
      const win = desk.querySelector(`.desk-window[data-window="${app.dataset.open}"]`);
      const open = app.dataset.open === "spotify" ? !player.hidden : Boolean(win && !win.hidden);
      app.classList.toggle("is-open", open);
    });
  }

  function openWindow(name, opener, byKeyboard) {
    const win = desk.querySelector(`.desk-window[data-window="${name}"]`);
    if (!win) return;

    // The video window plays whichever file was opened
    if (name === "video") {
      win.querySelector(".desk-window-title").textContent = opener.dataset.title;
      win.setAttribute("aria-label", opener.dataset.title);
      win.querySelector(".desk-window-body").innerHTML =
        `<iframe src="${video}" title="${opener.dataset.title}" allow="autoplay; encrypted-media; picture-in-picture" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>`;
    }

    const wasHidden = win.hidden;
    win.opener = opener;
    if (wasHidden) {
      place(win);
      win.hidden = false;
    }
    focusWindow(win);
    // Keyboard users land in the window, mouse users keep no focus ring
    if (byKeyboard) win.querySelector(".desk-window-close").focus({ preventScroll: true });
    markDock();

    if (wasHidden && window.gsap && !reduceMotion.matches) {
      gsap.fromTo(win, { opacity: 0, scale: 0.94, y: 14 }, { opacity: 1, scale: 1, y: 0, duration: 0.3, ease: "power3.out", clearProps: "opacity,transform" });
    }
  }

  function closeWindow(win) {
    win.hidden = true;
    if (win.dataset.window === "video") win.querySelector(".desk-window-body").innerHTML = ""; // Stops the sound
    markDock();
    if (win.contains(document.activeElement) && win.opener) win.opener.focus({ preventScroll: true });
  }

  windows.forEach((win) => {
    win.addEventListener("pointerdown", () => focusWindow(win));
    win.querySelector(".desk-window-close").addEventListener("click", () => closeWindow(win));

    // Drag by the bar
    const bar = win.querySelector(".desk-window-bar");
    let drag = null;

    bar.addEventListener("pointerdown", (event) => {
      if (event.button !== 0 || phone.matches || event.target.closest(".desk-window-lights")) return;
      drag = { x: event.clientX, y: event.clientY, left: win.offsetLeft, top: win.offsetTop };
      bar.setPointerCapture(event.pointerId);
      win.classList.add("is-dragging");
    });

    bar.addEventListener("pointermove", (event) => {
      if (!drag) return;
      const left = clamp(drag.left + event.clientX - drag.x, 80 - win.offsetWidth, desk.clientWidth - 80);
      const top = clamp(drag.top + event.clientY - drag.y, navBottom(), desk.clientHeight - 60);
      win.style.left = `${left}px`;
      win.style.top = `${top}px`;
    });

    const stop = () => {
      drag = null;
      win.classList.remove("is-dragging");
    };
    bar.addEventListener("pointerup", stop);
    bar.addEventListener("pointercancel", stop);
  });

  // ================================================= //
  // Spotify player                                    //
  // ================================================= //

  // No window here: the player floats above its dock icon. It loads on the
  // first open and keeps playing when hidden, like closing a popover.
  const player = desk.querySelector(".desk-player");
  const spotify = desk.querySelector('.desk-dock-app[data-open="spotify"]');

  function placePlayer() {
    if (phone.matches) {
      Object.assign(player.style, { left: "12px", right: "12px" });
      return;
    }
    const icon = spotify.getBoundingClientRect();
    const box = desk.getBoundingClientRect();
    const left = clamp(icon.left + icon.width / 2 - box.left - player.offsetWidth / 2, 8, desk.clientWidth - player.offsetWidth - 8);
    Object.assign(player.style, { left: `${left}px`, right: "" });
  }

  function togglePlayer(show) {
    if (show && !player.firstChild) {
      player.innerHTML = `<iframe src="https://open.spotify.com/embed/playlist/${player.dataset.playlist}" title="Spotify playlist" allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"></iframe>`;
    }
    player.hidden = !show;
    spotify.setAttribute("aria-expanded", show);
    markDock();
    if (!show) return;
    placePlayer();
    if (window.gsap && !reduceMotion.matches) {
      gsap.fromTo(player, { opacity: 0, scale: 0.94, y: 14 }, { opacity: 1, scale: 1, y: 0, duration: 0.3, ease: "power3.out", clearProps: "opacity,transform" });
    }
  }

  // Anything with data-open opens that window (dock apps, files)
  desk.querySelectorAll(".desk-dock-app, .desk-file").forEach((button) => {
    button.addEventListener("click", (event) => {
      if (button === spotify) return togglePlayer(player.hidden);
      openWindow(button.dataset.open, button, event.detail === 0);
    });
  });

  // ================================================= //
  // Icons on the desk                                 //
  // ================================================= //

  const icons = desk.querySelectorAll(".desk-icon");

  function select(icon) {
    icons.forEach((other) => other.classList.toggle("is-selected", other === icon));
  }

  function placeIcons() {
    if (phone.matches) {
      icons.forEach((icon) => (icon.style.transform = ""));
      return;
    }

    icons.forEach((icon) => {
      const x = clamp((desk.clientWidth * icon.dataset.x) / 100, 8, desk.clientWidth - 104);
      const y = clamp((desk.clientHeight * icon.dataset.y) / 100, navBottom(), desk.clientHeight - 236);
      icon.style.transform = `translate(${x}px, ${y}px)`;
      icon.dataset.left = x;
      icon.dataset.top = y;
    });
  }

  icons.forEach((icon, i) => {
    const button = icon.querySelector("button");
    let drag = null;
    icon.style.zIndex = i + 1;

    icon.addEventListener("pointerdown", (event) => {
      if (event.button !== 0) return;
      select(icon);
      if (phone.matches) return; // Phones scroll and tap, no dragging
      event.preventDefault();
      icon.setPointerCapture(event.pointerId);
      icon.style.zIndex = ++topZ;
      drag = { x: event.clientX, y: event.clientY, left: +icon.dataset.left, top: +icon.dataset.top, moved: false };
    });

    icon.addEventListener("pointermove", (event) => {
      if (!drag) return;
      const dx = event.clientX - drag.x;
      const dy = event.clientY - drag.y;
      if (!drag.moved && Math.hypot(dx, dy) < 4) return;
      drag.moved = true;
      icon.classList.add("is-dragging");
      const x = clamp(drag.left + dx, 4, desk.clientWidth - 100);
      const y = clamp(drag.top + dy, navBottom(), desk.clientHeight - 226);
      icon.style.transform = `translate(${x}px, ${y}px)`;
      icon.dataset.left = x;
      icon.dataset.top = y;
    });

    icon.addEventListener("pointerup", () => {
      if (drag && !drag.moved) openWindow(button.dataset.open, button);
      drag = null;
      icon.classList.remove("is-dragging");
    });

    // Phones and keyboards: a plain click opens it
    button.addEventListener("click", (event) => {
      if (event.detail === 0 || phone.matches) openWindow(button.dataset.open, button, event.detail === 0);
    });

    button.addEventListener("focus", () => select(icon));
  });

  // Clicking empty desk clears the selection
  desk.addEventListener("pointerdown", (event) => {
    if (!event.target.closest(".desk-icon, .desk-window, .desk-dock")) select(null);
    if (!player.hidden && !event.target.closest(".desk-player, .desk-dock")) togglePlayer(false);
  });

  // ================================================= //
  // Dock: icons grow under the cursor                 //
  // ================================================= //

  const dock = desk.querySelector(".desk-dock ul");
  const apps = [...desk.querySelectorAll(".desk-dock-app")];
  const base = 56; // Icon size at rest (px)
  const max = 96; // Size right under the cursor (px)
  const range = 140; // How far the growth reaches (px)
  const dockSizes = apps.map(() => base);
  let cursor = { x: 0, smooth: 0, active: false };
  let frame = 0;

  function grow() {
    let moving = false;
    cursor.smooth += (cursor.x - cursor.smooth) * 0.22;

    apps.forEach((app, i) => {
      const rect = app.getBoundingClientRect();
      const t = Math.max(0, 1 - Math.abs(cursor.smooth - (rect.left + rect.width / 2)) / range);
      const target = cursor.active ? base + (max - base) * t * t * (3 - 2 * t) : base;
      dockSizes[i] += (target - dockSizes[i]) * 0.28;
      if (Math.abs(target - dockSizes[i]) > 0.1) moving = true;
      app.style.width = app.style.height = `${dockSizes[i].toFixed(2)}px`;
    });

    frame = moving || cursor.active ? requestAnimationFrame(grow) : 0;
  }

  dock.addEventListener("pointermove", (event) => {
    if (!canHover.matches || phone.matches || reduceMotion.matches) return;
    if (!cursor.active) cursor.smooth = event.clientX;
    cursor.x = event.clientX;
    cursor.active = true;
    if (!frame) frame = requestAnimationFrame(grow);
  });

  dock.addEventListener("pointerleave", () => {
    cursor.active = false;
    if (!frame && !phone.matches) frame = requestAnimationFrame(grow);
  });

  // ================================================= //
  // Keys, resizing and the intro                      //
  // ================================================= //

  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;
    if (!player.hidden) {
      togglePlayer(false);
      spotify.focus({ preventScroll: true });
      return;
    }
    const open = [...desk.querySelectorAll(".desk-window:not([hidden])")];
    if (open.length) {
      closeWindow(open.sort((a, b) => b.style.zIndex - a.style.zIndex)[0]);
    } else {
      select(null);
    }
  });

  phone.addEventListener("change", () => {
    apps.forEach((app) => (app.style.width = app.style.height = ""));
    placeIcons();
    desk.querySelectorAll(".desk-window:not([hidden])").forEach(place);
    if (!player.hidden) placePlayer();
  });

  window.addEventListener("resize", () => {
    placeIcons();
    if (!player.hidden) placePlayer();
  });
  placeIcons();

  // The wallpaper comes into focus, then the menu bar, icons and dock arrive
  function intro() {
    if (!window.gsap || reduceMotion.matches) return;
    const timeline = gsap.timeline({ defaults: { ease: "power3.out" } });
    timeline
      .from(".desk-wallpaper", { filter: "blur(24px)", scale: 1.04, duration: 0.6, clearProps: "filter,transform" })
      .from(".desk-menu-bar", { y: -28, opacity: 0, duration: 0.45, clearProps: "transform,opacity" }, 0.2)
      .from(".desk-dock", { y: 80, opacity: 0, duration: 0.55, clearProps: "transform,opacity" }, 0.4);
    if (icons.length) timeline.from(".desk-icon button", { opacity: 0, scale: 0.6, y: 12, duration: 0.5, stagger: 0.05, clearProps: "transform,opacity" }, 0.3);
  }

  if (window.gsap) {
    intro();
  } else {
    window.addEventListener("load", intro, { once: true });
  }
}
