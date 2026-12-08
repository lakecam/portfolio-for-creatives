/* ----------------------------------------------------------------
   Prism Carousel
   ----------------------------------------------------------------
   Prism Carousel (React Bits Pro), ported to plain three.js so it
   works without React.

   A row of rounded cards with the picture in the middle in colour
   and the ones beside it smaller, dimmed and grey. Each new picture
   fills with colour behind a thin rainbow sweep, and the cards
   split into colour when they move fast.

   Drag, swipe, scroll sideways, use the arrow keys or the buttons
   to move. Clicking a card beside the middle one brings it in. It
   turns on its own every few seconds and stops while the pointer is
   over it. Reduced motion turns off the turning and the sweep.

   three.js is a big script, so it only loads once the carousel
   comes near the screen. Until then, or if WebGL isn't there, the
   first picture shows as a plain image.

   To use: a .prism-carousel holding a ul.prism-carousel-items, one
   li per picture with its img, a .main-caption title and a
   .figure-card-text line under it.

   Related files:
     • CSS: styles/prism-carousel.css
---------------------------------------------------------------- */

const threeUrl = "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js";

const SETTINGS = {
  aspect: 1.6, // Card shape, the same as the renders
  phoneAspect: 1.2, // Taller cards on phones, cropped from the middle
  size: 0.84, // How much of the height the middle card can fill
  neighborScale: 0.66, // Size of the cards beside it
  gap: 14,
  radius: 12, // Same corners as the figure card images
  dim: 0.2, // How much darker the side cards are
  sweep: 1, // Strength of the rainbow sweep
  sweepDuration: 1.1, // Seconds
  dispersion: 1, // Colour split when moving fast
  interval: 4.5, // Seconds between turns
  dpr: 2,
  reserve: 104, // Room under the cards for the caption and buttons
};

const SLOTS = 11;
const TAU = Math.PI * 2;
const REACH = 10;
const SOFT = 0.35;

const motion = window.matchMedia("(prefers-reduced-motion: reduce)");

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

const smooth = (t) => {
  const x = clamp(t, 0, 1);
  return x * x * (3 - 2 * x);
};

// Softened step used to blend each card's place and size
const rampArea = (u) => {
  if (u >= 1) return 0.5;
  if (u <= -1) return -0.5;
  return u - (u * Math.abs(u)) / 2;
};

const softHat = (x) => (rampArea(x + SOFT) - rampArea(x - SOFT)) / (2 * SOFT);

// Spring that settles a value onto its target
const springTo = (value, velocity, target, dt, response, ratio = 1) => {
  const omega = TAU / Math.max(response, 0.02);
  const substeps = Math.max(1, Math.ceil(dt / (1 / 120)));
  const h = dt / substeps;
  let v = velocity;
  let x = value;
  for (let i = 0; i < substeps; i++) {
    v += (omega * omega * (target - x) - 2 * ratio * omega * v) * h;
    x += v * h;
  }
  return [x, v];
};

const vertexShader = `
varying vec2 vUv;

void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const fragmentShader = `
precision highp float;

uniform sampler2D uImage;
uniform float uImageAspect;
uniform vec2 uSize;
uniform float uRadius;
uniform float uLoaded;
uniform float uBase;
uniform float uReveal;
uniform float uDirection;
uniform float uBand;
uniform float uSweep;
uniform float uSpreadPx;
uniform float uBright;
uniform float uAlpha;
varying vec2 vUv;

float roundBox(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + r;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}

vec3 spectrum(float t) {
  return clamp(0.5 + 0.5 * cos(6.2831853 * (t + vec3(0.0, 0.33, 0.67))), 0.0, 1.0);
}

vec3 sampleImage(vec2 uv) {
  float spread = uSpreadPx / max(uSize.x, uSize.y * uImageAspect);
  if (abs(spread) < 0.0004) return texture2D(uImage, uv).rgb;
  float jitter = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
  vec3 total = vec3(0.0);
  vec3 weights = vec3(0.0);
  for (int k = 0; k < 9; k++) {
    float t = (float(k) + jitter) / 9.0;
    vec3 w = spectrum(t * 0.82);
    total += texture2D(uImage, uv + vec2((t - 0.5) * spread, 0.0)).rgb * w;
    weights += w;
  }
  return total / weights;
}

void main() {
  vec2 p = (vUv - 0.5) * uSize;
  float d = roundBox(p, uSize * 0.5, min(uRadius, min(uSize.x, uSize.y) * 0.5));
  float aa = max(fwidth(d), 1e-3) * 0.75;
  float mask = 1.0 - smoothstep(-aa, aa, d);
  if (mask * uAlpha < 0.002) discard;

  float cardAspect = uSize.x / max(uSize.y, 1.0);
  vec2 uv = vUv - 0.5;
  if (cardAspect > uImageAspect) {
    uv.y *= uImageAspect / cardAspect;
  } else {
    uv.x *= cardAspect / uImageAspect;
  }
  uv += 0.5;

  vec3 full = sampleImage(uv);
  float luma = dot(full, vec3(0.2126, 0.7152, 0.0722));
  vec3 gray = vec3(luma);

  float along = uDirection > 0.0 ? vUv.x : 1.0 - vUv.x;
  float front = uReveal;
  float behind = uReveal < -0.5 ? 0.0 : 1.0 - smoothstep(front - uBand, front, along);
  float amount = max(uBase, behind);
  vec3 color = mix(gray, full, amount);
  if (uReveal > -0.5) {
    float mid = front - uBand * 0.5;
    float bandShape = exp(-pow((along - mid) / (uBand * 0.42), 2.0));
    vec3 light = spectrum(clamp((along - front + uBand) / uBand, 0.0, 1.0) * 0.82);
    color += light * bandShape * uSweep * 0.28 * (1.0 - uBase);
  }
  color *= uBright;

  vec3 placeholder = vec3(0.5);
  float loaded = clamp(uLoaded, 0.0, 1.0);
  vec3 rgb = mix(placeholder, color, loaded);
  float alpha = mask * uAlpha * mix(0.12, 1.0, loaded);
  gl_FragColor = vec4(rgb * alpha, alpha);
}
`;

// Draws the cards and handles dragging, scrolling and keys.
// Returns null when WebGL isn't there.
function createPrism(THREE, root, stage, sources, onActive) {
  const canvas = document.createElement("canvas");
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: false,
      premultipliedAlpha: true,
      powerPreference: "high-performance",
    });
  } catch {
    return null;
  }
  stage.appendChild(canvas);
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, -10, 10);
  const plane = new THREE.PlaneGeometry(1, 1);
  const blank = new THREE.DataTexture(new Uint8Array([128, 128, 128, 255]), 1, 1);
  blank.needsUpdate = true;

  const slots = Array.from({ length: SLOTS }, () => {
    const material = new THREE.ShaderMaterial({
      uniforms: {
        uImage: { value: blank },
        uImageAspect: { value: SETTINGS.aspect },
        uSize: { value: new THREE.Vector2(1, 1) },
        uRadius: { value: SETTINGS.radius },
        uLoaded: { value: 0 },
        uBase: { value: 0 },
        uReveal: { value: -1 },
        uDirection: { value: 1 },
        uBand: { value: 0.24 },
        uSweep: { value: 1 },
        uSpreadPx: { value: 0 },
        uBright: { value: 1 },
        uAlpha: { value: 1 },
      },
      vertexShader,
      fragmentShader,
      transparent: true,
      premultipliedAlpha: true,
      depthTest: false,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(plane, material);
    mesh.frustumCulled = false;
    mesh.visible = false;
    scene.add(mesh);
    return { mesh, index: 0, x: 0, y: 0, w: 0, h: 0, visible: false };
  });

  const count = sources.length;
  const wrap = (index) => ((index % count) + count) % count;

  let width = 1;
  let height = 1;
  let dpr = 1;
  let pos = 0;
  let posV = 0;
  let target = 0;
  let dragging = false;
  let settle = false;
  let wheelAt = 0;
  let active = 0;
  let reportedActive = NaN;
  let sweepIndex = 0;
  let sweepStart = motion.matches ? -10 : 0.35;
  let sweepDirection = 1;
  let hovered = null;
  let pointerInside = false;
  let time = 0;
  let autoClock = 0;
  let raf = 0;
  let timer = 0;
  let last = 0;
  let visible = false;
  let lost = false;
  let consumed = false;
  let lastMoveAt = 0;
  let press = null;
  const colors = new Map();
  const knotX = new Float64Array(REACH + 2);
  const knotW = new Float64Array(REACH + 2);
  let stride = 1;
  let activeHeight = 1;
  let neighborHeight = 1;
  let profileKey = "";

  const pictures = sources.map((src) => {
    const image = new Image();
    image.decoding = "async";
    const texture = new THREE.Texture(image);
    texture.colorSpace = THREE.NoColorSpace;
    texture.minFilter = THREE.LinearMipmapLinearFilter;
    texture.magFilter = THREE.LinearFilter;
    texture.generateMipmaps = true;
    texture.anisotropy = renderer.capabilities.getMaxAnisotropy();
    const picture = { texture, aspect: SETTINGS.aspect, ready: false, fade: 0 };
    image.onload = () => {
      picture.aspect = image.naturalWidth / Math.max(image.naturalHeight, 1);
      picture.ready = true;
      texture.needsUpdate = true;
      schedule();
    };
    image.src = src;
    return picture;
  });

  const resize = () => {
    const rect = root.getBoundingClientRect();
    const nextDpr = Math.min(window.devicePixelRatio || 1, SETTINGS.dpr);
    const nextWidth = Math.max(1, Math.round(rect.width));
    const nextHeight = Math.max(1, Math.round(rect.height));
    if (nextWidth === width && nextHeight === height && nextDpr === dpr) return false;
    width = nextWidth;
    height = nextHeight;
    dpr = nextDpr;
    renderer.setPixelRatio(dpr);
    renderer.setSize(width, height, false);
    camera.left = -width / 2;
    camera.right = width / 2;
    camera.top = height / 2;
    camera.bottom = -height / 2;
    camera.updateProjectionMatrix();
    return true;
  };

  // Card sizes for the current width and height. Narrow screens give
  // the middle card more of the width, and on phones it fills it.
  const metrics = () => {
    const phone = width < 600;
    const aspect = phone ? SETTINGS.phoneAspect : SETTINGS.aspect;
    const room = Math.max(height - SETTINGS.reserve, height * 0.5);
    const share = phone ? 1 : 0.62 + 0.22 * smooth((900 - width) / 500);
    const activeH = Math.min(room * (phone ? 1 : SETTINGS.size), (width * share) / aspect);
    const neighborH = activeH * SETTINGS.neighborScale;
    const widths = [activeH * aspect, neighborH * 0.72, neighborH * 0.24, neighborH * 0.08, 0];
    return { activeH, neighborH, widths, gap: SETTINGS.gap, lift: (height - room) / 2 };
  };

  // Works out where each card sits so the gaps stay even while they
  // grow and shrink
  const buildProfile = () => {
    const { activeH, neighborH, widths, gap } = metrics();
    activeHeight = activeH;
    neighborHeight = neighborH;
    const key = `${activeH}|${neighborH}|${gap}`;
    if (key === profileKey) return;
    profileKey = key;
    const centre = 1 - SOFT / 2;
    const side = SOFT / 4;
    for (let k = 0; k <= REACH + 1; k++) knotW[k] = widths[k] ?? 0;
    for (let pass = 0; pass < 60; pass++) {
      for (let k = 0; k <= REACH; k++) {
        const wanted = widths[k] ?? 0;
        const left = k === 0 ? knotW[1] : knotW[k - 1];
        knotW[k] = Math.max(0, (wanted - side * (left + knotW[k + 1])) / centre);
      }
    }
    knotW[REACH + 1] = 0;
    knotX[0] = 0;
    for (let k = 1; k <= REACH + 1; k++) {
      knotX[k] = knotX[k - 1] + (knotW[k - 1] + knotW[k]) / 2 + gap;
    }
    stride = knotX[1];
  };

  const sample = (knots, d, odd) => {
    let total = 0;
    const from = Math.ceil(d - 1 - SOFT);
    const to = Math.floor(d + 1 + SOFT);
    for (let k = from; k <= to; k++) {
      const weight = softHat(d - k);
      if (weight <= 0) continue;
      const value = knots[Math.min(Math.abs(k), REACH + 1)];
      total += weight * (odd && k < 0 ? -value : value);
    }
    return total;
  };

  const place = (d) => ({
    x: sample(knotX, d, true),
    w: Math.max(sample(knotW, d, false), 0),
    h: activeHeight + (neighborHeight - activeHeight) * smooth(Math.abs(d)),
  });

  const spacing = () => {
    buildProfile();
    return stride;
  };

  const step = (direction) => {
    target = Math.round(target) + direction;
    autoClock = 0;
    schedule();
  };

  const schedule = () => {
    if (lost || !visible || raf) return;
    if (timer) {
      window.clearTimeout(timer);
      timer = 0;
    }
    raf = requestAnimationFrame(frame);
  };

  const colorFor = (index) => {
    let entry = colors.get(index);
    if (!entry) {
      entry = { value: 0, velocity: 0 };
      colors.set(index, entry);
    }
    return entry;
  };

  function frame(now) {
    raf = 0;
    if (lost) return;
    const dt = last ? Math.min(Math.max((now - last) / 1000, 0), 0.05) : 1 / 60;
    last = now;
    time += dt;
    const reduced = motion.matches;
    let busy = false;

    // Turn on its own, unless the pointer is over it
    if (!reduced && !pointerInside && !press && count > 1) {
      autoClock += dt;
      if (autoClock >= SETTINGS.interval) {
        autoClock = 0;
        target = Math.round(target) + 1;
      }
    }

    if (settle && !press && now - wheelAt > 140) {
      settle = false;
      target = Math.round(target);
    }

    if (!dragging) {
      [pos, posV] = springTo(pos, posV, target, dt, reduced ? 0.05 : 0.62, 0.92);
      if (Math.abs(pos - target) < 1e-4 && Math.abs(posV) < 1e-4) {
        pos = target;
        posV = 0;
      } else {
        busy = true;
      }
    } else {
      posV *= Math.exp(-dt * 6);
      busy = true;
    }

    // A new middle card starts its colour sweep
    const nextActive = Math.round(pos);
    if (nextActive !== active) {
      sweepDirection = nextActive > active ? 1 : -1;
      const outgoing = colorFor(active);
      const revealed = clamp((time - sweepStart) / SETTINGS.sweepDuration, 0, 1);
      outgoing.value = Math.max(outgoing.value, revealed);
      active = nextActive;
      sweepIndex = active;
      sweepStart = time;
    }
    if (wrap(active) !== reportedActive) {
      reportedActive = wrap(active);
      onActive(reportedActive);
    }

    const { activeH, lift } = metrics();
    buildProfile();
    const c = Math.round(pos);

    const sweepProgress = reduced ? 2 : (time - sweepStart) / SETTINGS.sweepDuration;
    const band = 0.26;
    if (sweepProgress < 1.4) busy = true;
    const speed = Math.abs(posV) * spacing();
    const spreadPx = reduced ? 0 : clamp(speed * 0.006 * SETTINGS.dispersion, 0, 22) * Math.sign(posV);

    for (let k = 0; k < SLOTS; k++) {
      const slot = slots[k];
      const index = c - 5 + k;
      const d = index - pos;
      const spot = place(d);
      const alpha = smooth((3.6 - Math.abs(d)) / 0.8);
      slot.visible = spot.w > 0.5 && alpha > 0.002;
      slot.mesh.visible = slot.visible;
      slot.index = index;
      if (!slot.visible) continue;
      slot.x = spot.x;
      slot.y = lift;
      slot.w = spot.w;
      slot.h = spot.h;
      slot.mesh.position.set(spot.x, lift, 0);
      slot.mesh.scale.set(spot.w, spot.h, 1);

      const picture = pictures[wrap(index)];
      const uniforms = slot.mesh.material.uniforms;
      uniforms.uImage.value = picture.texture;
      uniforms.uImageAspect.value = picture.aspect;
      if (picture.ready && picture.fade < 1) {
        picture.fade = reduced ? 1 : Math.min(1, picture.fade + dt / 0.45);
        busy = true;
      }
      uniforms.uLoaded.value = picture.ready ? picture.fade : 0;
      uniforms.uSize.value.set(spot.w, spot.h);
      uniforms.uRadius.value = SETTINGS.radius * (spot.h / activeH);
      uniforms.uAlpha.value = alpha;
      uniforms.uBright.value = 1 - SETTINGS.dim * smooth(Math.abs(d));
      uniforms.uSpreadPx.value = spreadPx * (1 - smooth((Math.abs(d) - 0.5) / 1.5));
      uniforms.uSweep.value = SETTINGS.sweep;
      uniforms.uBand.value = band;
      uniforms.uDirection.value = sweepDirection;

      // The middle card sweeps into colour, the rest fade back to grey
      // (a side card under the pointer gets a little colour back)
      const entry = colorFor(index);
      const peek = hovered === index && index !== active ? 0.6 : 0;
      if (index === sweepIndex && index === active) {
        uniforms.uBase.value = Math.min(entry.value, 1);
        if (sweepProgress >= 1 + band) {
          entry.value = 1;
          entry.velocity = 0;
          uniforms.uReveal.value = -1;
          uniforms.uBase.value = 1;
        } else {
          uniforms.uReveal.value = sweepProgress * (1 + band);
        }
      } else {
        [entry.value, entry.velocity] = springTo(
          entry.value,
          entry.velocity,
          peek,
          dt,
          reduced ? 0.05 : peek > 0 ? 0.45 : 0.7,
        );
        if (Math.abs(entry.value - peek) > 1e-3) busy = true;
        uniforms.uBase.value = clamp(entry.value, 0, 1);
        uniforms.uReveal.value = -1;
      }
    }

    for (const key of Array.from(colors.keys())) {
      if (Math.abs(key - pos) > 8) colors.delete(key);
    }

    // The caption sits just under the middle card, as wide as it
    root.style.setProperty("--prism-caption-y", `${height / 2 - lift + activeH / 2 + 16}px`);
    root.style.setProperty("--prism-card-width", `${metrics().widths[0]}px`);
    renderer.render(scene, camera);

    if (busy || dragging || press || pointerInside) {
      schedule();
    } else if (!reduced && count > 1) {
      // Nothing moving, so wait for the next turn instead of drawing
      const remaining = Math.max(SETTINGS.interval - autoClock, 0);
      timer = window.setTimeout(() => {
        timer = 0;
        last = 0;
        autoClock = SETTINGS.interval;
        schedule();
      }, remaining * 1000);
    }
  }

  // Which card is under the pointer
  const pickAt = (clientX, clientY) => {
    const rect = root.getBoundingClientRect();
    const x = clientX - rect.left - width / 2;
    const y = -(clientY - rect.top - height / 2);
    let best = null;
    let bestDistance = Infinity;
    for (const slot of slots) {
      if (!slot.visible || slot.w < 6) continue;
      if (Math.abs(x - slot.x) <= slot.w / 2 && Math.abs(y - slot.y) <= slot.h / 2) {
        const distance = Math.abs(slot.index - pos);
        if (distance < bestDistance) {
          bestDistance = distance;
          best = slot.index;
        }
      }
    }
    return best;
  };

  const onMove = (event) => {
    if (event.pointerType !== "touch") {
      pointerInside = true;
      const next = pickAt(event.clientX, event.clientY);
      if (next !== hovered) {
        hovered = next;
        stage.style.cursor = next !== null && next !== Math.round(target) ? "pointer" : "";
      }
    }
    if (press && press.id === event.pointerId) {
      const dx = event.clientX - press.lastX;
      if (!press.moved && Math.abs(event.clientX - press.x) > 6) {
        press.moved = true;
        dragging = true;
        hovered = null;
        stage.style.cursor = "grabbing";
        try {
          stage.setPointerCapture(event.pointerId);
        } catch {}
      }
      if (press.moved) {
        const next = pos - dx / spacing();
        const t = performance.now();
        const gapTime = Math.max((t - lastMoveAt) / 1000, 1 / 240);
        lastMoveAt = t;
        posV += ((next - pos) / gapTime - posV) * 0.5;
        press.samples.push({ t, d: next - pos });
        while (press.samples.length && t - press.samples[0].t > 100) press.samples.shift();
        pos = next;
      }
      press.lastX = event.clientX;
    }
    schedule();
  };

  const onDown = (event) => {
    if (!event.isPrimary || event.button > 0) return;
    press = { id: event.pointerId, x: event.clientX, lastX: event.clientX, moved: false, samples: [] };
    consumed = false;
    posV = 0;
    schedule();
  };

  // Letting go keeps some of the throw, then lands on the nearest card
  const finish = (event) => {
    if (!press || press.id !== event.pointerId) return;
    const ended = press;
    press = null;
    try {
      if (stage.hasPointerCapture(event.pointerId)) stage.releasePointerCapture(event.pointerId);
    } catch {}
    if (ended.moved) {
      consumed = true;
      dragging = false;
      const now = performance.now();
      const recent = ended.samples.filter((item) => now - item.t < 100);
      let velocity = 0;
      if (recent.length > 1) {
        const span = Math.max((recent[recent.length - 1].t - recent[0].t) / 1000, 1 / 60);
        velocity = recent.reduce((sum, item) => sum + item.d, 0) / span;
      }
      velocity = clamp(velocity, -12, 12);
      posV = velocity;
      target = Math.round(pos + velocity * 0.18);
      autoClock = 0;
      stage.style.cursor = "";
    }
    schedule();
  };

  const onClick = (event) => {
    if (consumed) {
      consumed = false;
      return;
    }
    const index = pickAt(event.clientX, event.clientY);
    if (index === null || index === Math.round(target)) return;
    target = index;
    autoClock = 0;
    schedule();
  };

  const onLeave = (event) => {
    if (press && press.id === event.pointerId) return;
    pointerInside = false;
    hovered = null;
    stage.style.cursor = "";
    schedule();
  };

  // Only sideways scrolls move the cards, so the page still scrolls
  // past it as normal
  const onWheel = (event) => {
    if (Math.abs(event.deltaX) <= Math.abs(event.deltaY)) return;
    event.preventDefault();
    const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? height : 1;
    const delta = clamp(event.deltaX * unit, -240, 240);
    target = (settle ? target : Math.round(target)) + delta / 100;
    settle = true;
    wheelAt = performance.now();
    autoClock = 0;
    schedule();
  };

  const onKey = (event) => {
    if (event.key === "ArrowRight") {
      event.preventDefault();
      step(1);
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      step(-1);
    }
  };

  stage.addEventListener("pointerdown", onDown);
  stage.addEventListener("pointermove", onMove);
  stage.addEventListener("pointerup", finish);
  stage.addEventListener("pointercancel", finish);
  stage.addEventListener("pointerleave", onLeave);
  stage.addEventListener("click", onClick);
  stage.addEventListener("wheel", onWheel, { passive: false });
  root.addEventListener("keydown", onKey);

  new ResizeObserver(() => {
    if (resize()) schedule();
  }).observe(root);

  // Stop drawing while it's off screen
  new IntersectionObserver(
    ([entry]) => {
      visible = entry.isIntersecting;
      if (visible) {
        last = 0;
        schedule();
      } else {
        if (raf) cancelAnimationFrame(raf);
        raf = 0;
        if (timer) window.clearTimeout(timer);
        timer = 0;
      }
    },
    { rootMargin: "80px" },
  ).observe(root);

  canvas.addEventListener("webglcontextlost", (event) => {
    event.preventDefault();
    lost = true;
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
  });
  canvas.addEventListener("webglcontextrestored", () => {
    lost = false;
    pictures.forEach((picture) => (picture.texture.needsUpdate = true));
    schedule();
  });

  resize();
  schedule();

  return { step };
}

// Adds the caption, buttons and counter, then starts the cards
function setUpCarousel(THREE, root) {
  const list = root.querySelector(".prism-carousel-items");
  const rows = Array.from(list.children);
  const sources = rows.map((row) => row.querySelector("img").src);

  const stage = document.createElement("div");
  stage.className = "prism-carousel-stage";
  root.prepend(stage);

  const bar = document.createElement("div");
  bar.className = "prism-carousel-bar";
  bar.innerHTML = `
    <p class="prism-carousel-caption" aria-live="polite">
      <span class="main-caption"></span>
      <span class="figure-card-text"></span>
    </p>
    <div class="prism-carousel-controls">
      <button class="prism-carousel-button" type="button" aria-label="Previous picture">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 18-6-6 6-6" /></svg>
      </button>
      <span class="prism-carousel-count"></span>
      <button class="prism-carousel-button" type="button" aria-label="Next picture">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 18 6-6-6-6" /></svg>
      </button>
    </div>`;
  root.append(bar);

  const caption = bar.querySelector(".prism-carousel-caption");
  const title = caption.querySelector(".main-caption");
  const text = caption.querySelector(".figure-card-text");
  const counter = bar.querySelector(".prism-carousel-count");
  const [previous, next] = bar.querySelectorAll("button");

  const show = (index) => {
    const row = rows[index];
    title.textContent = row.querySelector(".main-caption").textContent;
    text.textContent = row.querySelector(".figure-card-text").textContent;
    counter.textContent = `${index + 1} / ${rows.length}`;
    caption.dataset.marker = index % 3; // Peach, lime, blue, then round again
    rows.forEach((item, i) => item.classList.toggle("is-current", i === index));
    if (!motion.matches) {
      caption.animate(
        [
          { opacity: 0, transform: "translateY(6px)" },
          { opacity: 1, transform: "translateY(0)" },
        ],
        { duration: 460, easing: "cubic-bezier(0.22, 1, 0.36, 1)" },
      );
      // The highlighter swipes across the title, left to right
      title.animate([{ backgroundSize: "0% 100%" }, { backgroundSize: "100% 100%" }], {
        duration: 420,
        delay: 160,
        easing: "cubic-bezier(0.5, 0, 0.25, 1)",
        fill: "backwards",
      });
    }
  };

  const prism = createPrism(THREE, root, stage, sources, show);

  if (prism) {
    root.classList.add("is-running");
    previous.addEventListener("click", () => prism.step(-1));
    next.addEventListener("click", () => prism.step(1));
    return;
  }

  // No WebGL: the buttons flip through the plain images instead
  let current = 0;
  const flip = (direction) => {
    current = (current + direction + rows.length) % rows.length;
    show(current);
  };
  root.classList.add("is-still");
  previous.addEventListener("click", () => flip(-1));
  next.addEventListener("click", () => flip(1));
  root.addEventListener("keydown", (event) => {
    if (event.key === "ArrowRight") flip(1);
    if (event.key === "ArrowLeft") flip(-1);
  });
  show(0);
}

const carouselObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      carouselObserver.unobserve(entry.target);
      import(threeUrl).then((THREE) => setUpCarousel(THREE, entry.target));
    });
  },
  { rootMargin: "50% 0px" },
);

document.querySelectorAll(".prism-carousel").forEach((carousel) => carouselObserver.observe(carousel));
