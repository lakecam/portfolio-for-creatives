/* ----------------------------------------------------------------
   Dice Roll
   ----------------------------------------------------------------
   A real 3D die on About, drawn with three.js. Pick it up and shake
   it (drag it quickly back and forth): it rattles in your hand, and
   when you let go it tumbles the way you threw it, bounces twice and
   lands with any one of its six sides facing up.

   Works with about-float.js, which does the dragging. The die keeps
   its position in data-x / data-y so it can be picked up again.

   Related files:
     • CSS: styles/dice-roll.css
---------------------------------------------------------------- */

import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

const BODY = "#f5f3ee"; // Warm white
const PIP = "#1c1c1f"; // Near black
const ONE = "#7c3aed"; // Violet, the single pip

// Where the pips sit on each side, as fractions of the side
const LAYOUTS = {
  1: [[0.5, 0.5]],
  2: [[0.28, 0.28], [0.72, 0.72]],
  3: [[0.27, 0.27], [0.5, 0.5], [0.73, 0.73]],
  4: [[0.28, 0.28], [0.72, 0.28], [0.28, 0.72], [0.72, 0.72]],
  5: [[0.27, 0.27], [0.73, 0.27], [0.5, 0.5], [0.27, 0.73], [0.73, 0.73]],
  6: [[0.28, 0.25], [0.72, 0.25], [0.28, 0.5], [0.72, 0.5], [0.28, 0.75], [0.72, 0.75]],
};

// Box sides in three.js order (+x, -x, +y, -y, +z, -z); opposite sides add up to 7
const SIDES = [3, 4, 1, 6, 2, 5];
const NORMALS = [
  new THREE.Vector3(1, 0, 0),
  new THREE.Vector3(-1, 0, 0),
  new THREE.Vector3(0, 1, 0),
  new THREE.Vector3(0, -1, 0),
  new THREE.Vector3(0, 0, 1),
  new THREE.Vector3(0, 0, -1),
];

// Each side gets a colour map (the pips) and a normal map that presses
// every pip into the surface as a small round dimple
function drawSide(value) {
  const size = 512;
  const radius = size * (value === 1 ? 0.12 : 0.085);
  const pips = LAYOUTS[value].map(([x, y]) => [x * size, y * size]);

  const colour = document.createElement("canvas");
  colour.width = colour.height = size;
  const ctx = colour.getContext("2d");
  ctx.fillStyle = BODY;
  ctx.fillRect(0, 0, size, size);
  ctx.fillStyle = value === 1 ? ONE : PIP;
  pips.forEach(([cx, cy]) => {
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.fill();
  });

  const bump = document.createElement("canvas");
  bump.width = bump.height = size;
  const bctx = bump.getContext("2d");
  const image = bctx.createImageData(size, size);
  const rim = radius * 1.08; // The dimple's edge rounds over just outside the paint
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let nx = 0;
      let ny = 0;
      for (const [cx, cy] of pips) {
        const dx = x - cx;
        const dy = cy - y;
        const distance = Math.hypot(dx, dy);
        if (distance < rim) {
          // A shallow bowl: the surface tilts toward the middle of the pip
          const tilt = 0.9 * Math.sin((distance / rim) * Math.PI * 0.5);
          nx = (-dx / (distance || 1)) * tilt;
          ny = (-dy / (distance || 1)) * tilt;
        }
      }
      const nz = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny));
      const i = (y * size + x) * 4;
      image.data[i] = (nx * 0.5 + 0.5) * 255;
      image.data[i + 1] = (ny * 0.5 + 0.5) * 255;
      image.data[i + 2] = (nz * 0.5 + 0.5) * 255;
      image.data[i + 3] = 255;
    }
  }
  bctx.putImageData(image, 0, 0);

  const map = new THREE.CanvasTexture(colour);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  const normalMap = new THREE.CanvasTexture(bump);
  normalMap.anisotropy = 8;
  return { map, normalMap };
}

// The die turned so `value` faces up, then turned `yaw` around the vertical
function restingOn(value, yaw) {
  const normal = NORMALS[SIDES.indexOf(value)];
  const up = new THREE.Quaternion().setFromUnitVectors(normal, new THREE.Vector3(0, 1, 0));
  const turn = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw);
  return turn.multiply(up);
}

async function initDiceRoll() {
  const die = document.querySelector(".about-die");
  if (!die) return;

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas: die, alpha: true, antialias: true });
  } catch (error) {
    die.classList.add("is-flat"); // No WebGL: the CSS shows the die photo instead
    return;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.toneMapping = THREE.NeutralToneMapping;

  const scene = new THREE.Scene();
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.55; // Real reflections on the gloss; the light below still shapes the sides

  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 20);
  // Far enough back that every corner stays inside the canvas, even mid-tumble
  camera.position.set(0, 2.15, 3.05);
  camera.lookAt(0, 0, 0);

  // Strong light from the upper left: the top is brightest, the left side
  // in between and the right side in shade, so every edge reads clearly
  const key = new THREE.DirectionalLight("#ffffff", 2.2);
  key.position.set(-1, 4.5, 1.2);
  const fill = new THREE.DirectionalLight("#d9d0ff", 0.8); // Soft violet from the right, so that side isn't too dark
  fill.position.set(3, 1, 2);
  scene.add(key, fill);

  const materials = SIDES.map((value) => {
    const { map, normalMap } = drawSide(value);
    return new THREE.MeshPhysicalMaterial({
      map,
      normalMap,
      normalScale: new THREE.Vector2(1.4, 1.4),
      roughness: 0.28,
      clearcoat: 1,
      clearcoatRoughness: 0.12,
    });
  });
  const cube = new THREE.Mesh(new RoundedBoxGeometry(1, 1, 1, 10, 0.16), materials);
  cube.quaternion.copy(restingOn(1, THREE.MathUtils.degToRad(35)));
  scene.add(cube);

  // Get the glossy material ready in the background first, so the page
  // doesn't freeze while it's prepared for the first frame
  await renderer.compileAsync(scene, camera).catch(() => {});

  const render = () => renderer.render(scene, camera);
  const fit = () => {
    const size = die.clientWidth;
    if (!size) return;
    renderer.setSize(size, size, false);
    render();
  };
  new ResizeObserver(fit).observe(die);

  const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
  let samples = [];
  let turns = 0;
  let lastDirX = 0;
  let lastDirY = 0;
  let shaken = false;

  const resetShake = () => {
    samples = [];
    turns = 0;
    lastDirX = 0;
    lastDirY = 0;
    shaken = false;
    die.classList.remove("is-rattling");
  };

  die.addEventListener("pointerdown", resetShake);

  // A shake is the pointer changing direction three times in quick succession
  die.addEventListener("pointermove", (event) => {
    if (!die.classList.contains("is-dragging")) return;
    const now = event.timeStamp;
    const last = samples[samples.length - 1];
    samples.push({ x: event.clientX, y: event.clientY, t: now });
    samples = samples.filter((s) => now - s.t < 160);
    if (!last) return;

    const dx = event.clientX - last.x;
    const dy = event.clientY - last.y;
    const dirX = Math.abs(dx) > 4 ? Math.sign(dx) : 0;
    const dirY = Math.abs(dy) > 4 ? Math.sign(dy) : 0;

    if ((dirX && lastDirX && dirX !== lastDirX) || (dirY && lastDirY && dirY !== lastDirY)) {
      turns += 1;
    }
    if (dirX) lastDirX = dirX;
    if (dirY) lastDirY = dirY;

    if (turns >= 3 && !shaken) {
      shaken = true;
      die.classList.add("is-rattling");
    }
  });

  die.addEventListener("pointerup", () => {
    if (!shaken) return resetShake();

    // Throw it the way the pointer was last moving (sideways if it was held still)
    const first = samples[0];
    const end = samples[samples.length - 1];
    let throwX = end && first ? end.x - first.x : 0;
    let throwY = end && first ? end.y - first.y : 0;
    const length = Math.hypot(throwX, throwY);
    if (length < 10) {
      throwX = Math.random() < 0.5 ? -1 : 1;
      throwY = 0;
    } else {
      throwX /= length;
      throwY /= length;
    }
    resetShake();
    die.setAttribute("data-rolling", "");
    die.dispatchEvent(new CustomEvent("dice-thrown", { bubbles: true }));
    const land = () => {
      die.removeAttribute("data-rolling");
      die.dispatchEvent(new CustomEvent("dice-landed", { bubbles: true }));
      // Says what came up, in the same toast as "Copied"
      document.dispatchEvent(
        new CustomEvent("show-toast", {
          detail: { title: `Rolled a ${value}`, text: "Shake it again for another go", from: die },
        })
      );
    };

    // Any side can come up, turned a little differently each time
    const value = 1 + Math.floor(Math.random() * 6);
    const target = restingOn(value, THREE.MathUtils.degToRad(20 + Math.random() * 50));
    const start = cube.quaternion.clone();

    const distance = 90 + Math.random() * 70;
    const startX = Number(die.dataset.x || 0);
    const startY = Number(die.dataset.y || 0);
    const endX = startX + throwX * distance;
    const endY = startY + throwY * distance * 0.5;
    die.dataset.x = endX;
    die.dataset.y = endY;
    die.style.translate = `${endX}px ${endY}px`;

    if (calm.matches) {
      cube.quaternion.copy(target);
      render();
      return land();
    }

    // Hops across the page, squashing a little on each landing
    const at = (share, lift) =>
      `${startX + (endX - startX) * share}px ${startY + (endY - startY) * share - lift}px`;
    die.animate(
      [
        { offset: 0, translate: at(0, 0), scale: "1 1" },
        { offset: 0.3, translate: at(0.45, 70), scale: "1 1" },
        { offset: 0.5, translate: at(0.7, 0), scale: "1.08 0.9" },
        { offset: 0.66, translate: at(0.84, 26), scale: "1 1" },
        { offset: 0.8, translate: at(0.95, 0), scale: "1.04 0.95" },
        { offset: 0.9, translate: at(0.99, 7), scale: "1 1" },
        { offset: 1, translate: at(1, 0), scale: "1 1" },
      ],
      { duration: 1100, easing: "linear" }
    );

    // Tumbles over twice along the throw, slowing into the side it lands on
    const axis = new THREE.Vector3(throwY, 0, -throwX).normalize();
    const spin = new THREE.Quaternion();
    const settled = new THREE.Quaternion();
    const began = performance.now();
    const step = (now) => {
      const t = Math.min((now - began) / 1100, 1);
      const eased = 1 - Math.pow(1 - t, 3);
      settled.slerpQuaternions(start, target, eased);
      spin.setFromAxisAngle(axis, Math.PI * 4 * (1 - eased));
      cube.quaternion.multiplyQuaternions(spin, settled);
      render();
      if (t < 1) requestAnimationFrame(step);
      else land();
    };
    requestAnimationFrame(step);
  });
}

initDiceRoll();
