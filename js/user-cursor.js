/* ------------------------------------------------------------------- */
/* User Cursor                                                         */
/* Swaps the mouse pointer for an arrow with a name tag, like someone  */
/* else working in the same file. The arrow and the tag follow the     */
/* pointer on springs, the tag a little behind. It floats above        */
/* everything in the section, the device mockup included.              */
/*                                                                     */
/* Usage: <section data-user-cursor="You">…</section>                  */
/* Optional: data-user-cursor-color, data-user-cursor-text-color.      */
/*                                                                     */
/* Mouse and trackpad only: touch screens keep their normal behaviour. */
/* Based on React Bits' User Cursor (MIT + Commons Clause).            */
/* Needs user-cursor.css. Safely delete this file if unused.           */
/* ------------------------------------------------------------------- */

(() => {
  const SETTINGS = {
    color: "#F39C2A",
    textColor: "#ffffff",
    size: 28, // arrow size in px
    tilt: -14, // arrow angle in degrees
    pressScale: 0.92,
    // Lower stiffness = floatier
    spring: { stiffness: 380, damping: 32, mass: 0.6 },
    labelSpring: { stiffness: 220, damping: 26, mass: 0.7 },
  };

  const ARROW =
    '<svg width="SIZE" height="SIZE" viewBox="0 0 24 24" fill="none" aria-hidden="true">' +
    '<path d="M5.2 3.4c-.7-.3-1.5.4-1.2 1.1l5.7 14.8c.3.8 1.5.8 1.8 0l2.4-6 6-2.4c.8-.3.8-1.5 0-1.8L5.2 3.4Z" ' +
    'fill="COLOR" stroke="rgba(0,0,0,0.18)" stroke-width="1.2" stroke-linejoin="round"/></svg>';

  // One axis of a damped spring, stepped once per frame
  const createSpring = ({ stiffness, damping, mass }) => ({
    value: 0,
    velocity: 0,
    target: 0,
    step(dt) {
      const force = -stiffness * (this.value - this.target) - damping * this.velocity;
      this.velocity += (force / mass) * dt;
      this.value += this.velocity * dt;
    },
    settled() {
      return Math.abs(this.value - this.target) < 0.05 && Math.abs(this.velocity) < 0.05;
    },
    jump(to) {
      this.value = this.target = to;
      this.velocity = 0;
    },
  });

  const start = (host) => {
    const color = host.dataset.userCursorColor || SETTINGS.color;
    const textColor = host.dataset.userCursorTextColor || SETTINGS.textColor;
    const size = SETTINGS.size;

    const layer = document.createElement("div");
    layer.className = "user-cursor-layer";
    layer.setAttribute("aria-hidden", "true");

    const arrow = document.createElement("div");
    arrow.className = "user-cursor-follower";
    arrow.innerHTML =
      '<div class="user-cursor-body">' +
      ARROW.replace(/SIZE/g, size).replace("COLOR", color) +
      "</div>";

    const label = document.createElement("div");
    label.className = "user-cursor-follower";
    const pill = document.createElement("div");
    pill.className = "user-cursor-body user-cursor-pill";
    pill.textContent = host.dataset.userCursor || "You";
    Object.assign(pill.style, {
      background: color,
      color: textColor,
      fontSize: `${size * 0.5}px`,
      paddingInline: `${size * 0.43}px`,
      paddingBlock: `${size * 0.18}px`,
      translate: `${size * 0.9}px ${size * 0.2 + 6}px`,
    });
    label.append(pill);

    layer.append(arrow, label);
    host.append(layer);
    host.classList.add("has-user-cursor");

    const ax = createSpring(SETTINGS.spring);
    const ay = createSpring(SETTINGS.spring);
    const lx = createSpring(SETTINGS.labelSpring);
    const ly = createSpring(SETTINGS.labelSpring);
    const springs = [ax, ay, lx, ly];

    let raf = 0;
    let last = 0;

    const render = () => {
      arrow.style.transform = `translate3d(${ax.value}px, ${ay.value}px, 0) rotate(${SETTINGS.tilt}deg)`;
      label.style.transform = `translate3d(${lx.value}px, ${ly.value}px, 0)`;
    };

    const frame = (now) => {
      raf = 0;
      const dt = last ? Math.min((now - last) / 1000, 1 / 30) : 1 / 60;
      last = now;
      // Small sub-steps keep the stiff spring stable at low frame rates
      for (let i = 0; i < 4; i++) springs.forEach((s) => s.step(dt / 4));
      render();
      if (!springs.every((s) => s.settled())) raf = requestAnimationFrame(frame);
      else last = 0;
    };

    const point = (event) => {
      const rect = host.getBoundingClientRect();
      return { x: event.clientX - rect.left, y: event.clientY - rect.top };
    };

    host.addEventListener("pointerenter", (event) => {
      if (event.pointerType !== "mouse") return;
      const { x, y } = point(event);
      // Appear at the pointer instead of flying in from the last spot
      ax.jump(x); ay.jump(y); lx.jump(x); ly.jump(y);
      render();
      layer.classList.add("is-visible");
    });

    host.addEventListener("pointermove", (event) => {
      if (event.pointerType !== "mouse") return;
      const { x, y } = point(event);
      ax.target = lx.target = x;
      ay.target = ly.target = y;
      if (!layer.classList.contains("is-visible")) {
        ax.jump(x); ay.jump(y); lx.jump(x); ly.jump(y);
        layer.classList.add("is-visible");
      }
      if (!raf) raf = requestAnimationFrame(frame);
    });

    const hide = () => layer.classList.remove("is-visible", "is-pressed");
    host.addEventListener("pointerleave", hide);
    window.addEventListener("blur", hide);
    host.addEventListener("pointerdown", () => layer.classList.add("is-pressed"));
    window.addEventListener("pointerup", () => layer.classList.remove("is-pressed"));
    layer.style.setProperty("--user-cursor-press", SETTINGS.pressScale);
  };

  const init = () => {
    if (!matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    document.querySelectorAll("[data-user-cursor]").forEach(start);
  };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
