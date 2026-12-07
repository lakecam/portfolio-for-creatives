/**
 * Glass Cursor
 *
 * A blob of glass follows the mouse over an image and bends, blurs and
 * lights the picture underneath it, leaving a short melting trail.
 * Plain WebGL, no libraries. Mouse only; touch and reduced motion get the
 * still image.
 *
 * To customize:
 * 1. Add the attribute "data-glass-cursor" to a positioned element that
 *    holds a cover image (an <img> filling it with object-fit: cover).
 * 2. Optional: to keep parts of the image clear (like phones), add
 *    data-glass-mask="/path/to/mask.png", a black and white image the
 *    same shape as the photo. White is where the glass shows.
 *    Pair it with data-glass-background="/path/to/background.webp", the
 *    same picture without the devices on it, so the glass only ever bends
 *    the background and nothing from the devices smears into it.
 * 3. Tune the numbers in SETTINGS below.
 * 4. Load glass-cursor.css and this file on the page.
 */

const SETTINGS = {
  dampening: 0, // Follow lag: 0 is instant, close to 1 is slow
  blobSize: 0.04, // Blob radius, as a share of the image height
  trailLength: 40, // Trail points (max 40)
  tailFade: 0.3, // How quickly the tail shrinks
  threshold: 0.6, // Where the blob's edge sits
  refraction: 0.3, // How strongly the glass bends the picture
  blurSpread: 0.3, // Blur under the glass
  borderGlow: 0.15, // Brightness of the glass rim
  specularGain: 0.2, // Highlight on the glass
  warpAmount: 25, // Wobble of the trail
  warpScale: 5, // Size of the wobble
};

const MAX_TRAIL = 40;

const VERTEX = `
attribute vec2 aPos;
varying vec2 vPos;
void main() {
  vPos = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`;

const FRAGMENT = `
precision highp float;
varying vec2 vPos;

#define MAX_TRAIL 40
#define INV_81 0.01234567901

uniform sampler2D uImage;
uniform sampler2D uMask;
uniform sampler2D uBackground;
uniform vec2 uViewport;
uniform vec2 uInvViewport;
uniform float uImgRatio;
uniform vec2 uTrail[MAX_TRAIL];
uniform float uRadii[MAX_TRAIL];
uniform int uTrailCount;
uniform float uPresence;
uniform float uThreshold;
uniform float uRefract;
uniform float uSpread;
uniform float uRim;
uniform float uSpec;
uniform vec2 uBlobCenter;
uniform float uWarp;
uniform float uWarpScale;
uniform float uTime;
uniform vec2 uBoundsMin;
uniform vec2 uBoundsMax;

vec2 coverScale;

vec2 coverFit(vec2 c) {
  return (c - 0.5) * coverScale + 0.5;
}

float capsule(vec2 p, vec2 a, vec2 b, float r) {
  vec2 pa = p - a;
  vec2 ba = b - a;
  float h = clamp(dot(pa, ba) / (dot(ba, ba) + 1e-8), 0.0, 1.0);
  float d = length(pa - ba * h);
  return (r * r) / (d * d + 1e-6);
}

float metafield(vec2 p) {
  float f = 0.0;
  vec2 asp = vec2(uViewport.x * uInvViewport.y, 1.0);
  vec2 q = p;
  if (uWarp > 0.0) {
    float wk = uWarp * 0.0008;
    float px = p.x * uWarpScale;
    float py = p.y * uWarpScale;
    float t1 = uTime * 2.3;
    float t2 = uTime * 1.7;
    q.x += (sin(py + t1) * 0.6 + sin(py * 2.3 + px * 0.7 + t2) * 0.4) * wk;
    q.y += (cos(px + t2) * 0.6 + cos(px * 2.1 + py * 0.9 + t1) * 0.4) * wk;
  }
  q *= asp;
  for (int i = 0; i < MAX_TRAIL; i++) {
    if (i >= uTrailCount) break;
    float r0 = uRadii[i];
    vec2 a = (uTrail[i] * uInvViewport) * asp;
    if (i < uTrailCount - 1) {
      vec2 b = (uTrail[i + 1] * uInvViewport) * asp;
      f += capsule(q, a, b, (r0 + uRadii[i + 1]) * 0.5);
    } else {
      vec2 d = q - a;
      f += (r0 * r0) / (dot(d, d) + 1e-6);
    }
  }
  return f;
}

void main() {
  float vr = uViewport.x * uInvViewport.y;
  coverScale = vr > uImgRatio ? vec2(1.0, uImgRatio / vr) : vec2(vr / uImgRatio, 1.0);
  vec2 st = vPos;
  vec3 base = texture2D(uImage, coverFit(st)).rgb;

  if (st.x < uBoundsMin.x || st.x > uBoundsMax.x || st.y < uBoundsMin.y || st.y > uBoundsMax.y) {
    gl_FragColor = vec4(base, 1.0);
    return;
  }

  float nf = metafield(st) / uThreshold;
  float fill = smoothstep(0.5, 1.0, nf);
  float edge = smoothstep(0.35, 0.55, nf) - smoothstep(0.7, 0.95, nf);
  float mask = smoothstep(0.0, 1.0, clamp(fill + edge * 0.5, 0.0, 1.0)) * uPresence;
  mask *= texture2D(uMask, coverFit(st)).r;

  if (mask < 0.001) {
    gl_FragColor = vec4(base, 1.0);
    return;
  }

  vec2 bent = (st - uBlobCenter) * (1.0 - uRefract * fill) + uBlobCenter;
  vec2 baseFit = coverFit(bent);
  vec2 tapStep = coverScale * uSpread * uInvViewport;
  vec4 px = vec4(0.0);
  for (float i = -4.0; i <= 4.0; i++) {
    for (float j = -4.0; j <= 4.0; j++) {
      px += texture2D(uBackground, baseFit + vec2(i, j) * tapStep);
    }
  }
  px *= INV_81;

  vec2 dh = st - uTrail[0] * uInvViewport;
  float glow = clamp((clamp(dh.y, 0.0, 0.15) + 0.06) * 2.5, 0.0, 1.0);
  vec4 lit = clamp(px + vec4(fill) * glow * uSpec + vec4(edge) * uRim, 0.0, 1.0);
  gl_FragColor = vec4(mix(base, lit.rgb, mask), 1.0);
}
`;

function startGlassCursor(host) {
  const img = host.querySelector("img");
  if (!img) return;

  const canvas = document.createElement("canvas");
  canvas.className = "glass-cursor-canvas";
  canvas.setAttribute("aria-hidden", "true");
  const gl = canvas.getContext("webgl", { alpha: false, antialias: false, premultipliedAlpha: false });
  if (!gl) return;

  const compile = (type, source) => {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    return gl.getShaderParameter(shader, gl.COMPILE_STATUS) ? shader : null;
  };
  const vs = compile(gl.VERTEX_SHADER, VERTEX);
  const fs = compile(gl.FRAGMENT_SHADER, FRAGMENT);
  if (!vs || !fs) return;
  const program = gl.createProgram();
  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;
  gl.useProgram(program);

  const quad = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, quad);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const aPos = gl.getAttribLocation(program, "aPos");
  gl.enableVertexAttribArray(aPos);
  gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

  const u = {};
  for (const name of ["uImage", "uMask", "uBackground", "uViewport", "uInvViewport", "uImgRatio", "uTrail", "uRadii", "uTrailCount", "uPresence", "uThreshold", "uRefract", "uSpread", "uRim", "uSpec", "uBlobCenter", "uWarp", "uWarpScale", "uTime", "uBoundsMin", "uBoundsMax"]) {
    u[name] = gl.getUniformLocation(program, name);
  }

  let ready = false;
  let imgRatio = 1;
  const texture = (unit, source) => {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    if (source) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, source);
    else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, 1, 1, 0, gl.RGB, gl.UNSIGNED_BYTE, new Uint8Array([255, 255, 255]));
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  };
  gl.uniform1i(u.uImage, 0);
  gl.uniform1i(u.uMask, 1);
  gl.uniform1i(u.uBackground, 2);

  // Very large images are drawn smaller first so every graphics card takes them
  const maxSize = Math.min(gl.getParameter(gl.MAX_TEXTURE_SIZE), 4096);
  const fit = (source) => {
    const w = source.naturalWidth;
    const h = source.naturalHeight;
    if (w <= maxSize && h <= maxSize) return source;
    const scale = maxSize / Math.max(w, h);
    const small = document.createElement("canvas");
    small.width = Math.round(w * scale);
    small.height = Math.round(h * scale);
    small.getContext("2d").drawImage(source, 0, 0, small.width, small.height);
    return small;
  };

  // No mask: the glass shows everywhere until one loads
  texture(1, null);
  const maskSrc = host.dataset.glassMask;
  if (maskSrc) {
    const maskImg = new Image();
    maskImg.onload = () => texture(1, fit(maskImg));
    maskImg.src = maskSrc;
  }

  // What the glass bends: a device-free copy if there is one, else the image
  const backgroundSrc = host.dataset.glassBackground;
  let backgroundLoaded = false;
  if (backgroundSrc) {
    const backgroundImg = new Image();
    backgroundImg.onload = () => {
      texture(2, fit(backgroundImg));
      backgroundLoaded = true;
    };
    backgroundImg.src = backgroundSrc;
  }

  const upload = () => {
    const source = fit(img);
    texture(0, source);
    if (!backgroundLoaded) texture(2, source);
    imgRatio = img.naturalWidth / img.naturalHeight;
    ready = true;
  };
  if (img.complete && img.naturalWidth) upload();
  else img.addEventListener("load", upload, { once: true });

  img.after(canvas);

  const trail = new Float32Array(MAX_TRAIL * 2).fill(-9999);
  const radii = new Float32Array(MAX_TRAIL);
  const target = [-9999, -9999];
  const smooth = [-9999, -9999];
  let count = 0;
  let presence = 0;
  let width = 1;
  let height = 1;
  let rect = host.getBoundingClientRect();
  let frame = 0;
  let last = 0;
  const startTime = performance.now();

  const resize = () => {
    rect = host.getBoundingClientRect();
    width = Math.max(1, rect.width);
    height = Math.max(1, rect.height);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    gl.viewport(0, 0, canvas.width, canvas.height);
  };
  resize();
  new ResizeObserver(resize).observe(host);
  window.addEventListener("scroll", () => (rect = host.getBoundingClientRect()), { passive: true });

  const draw = (now) => {
    const dt = Math.min((now - (last || now)) / 1000, 0.1);
    last = now;
    const active = target[0] > -999;
    const length = Math.min(SETTINGS.trailLength, MAX_TRAIL);

    if (active) {
      if (smooth[0] < -999) {
        smooth[0] = target[0];
        smooth[1] = target[1];
        for (let i = 0; i < MAX_TRAIL; i++) {
          trail[i * 2] = smooth[0];
          trail[i * 2 + 1] = height - smooth[1];
        }
        count = length;
      } else {
        const ease = 1 - Math.pow(SETTINGS.dampening, Math.min(dt * 60, 4));
        smooth[0] += (target[0] - smooth[0]) * ease;
        smooth[1] += (target[1] - smooth[1]) * ease;
        trail.copyWithin(2, 0, (MAX_TRAIL - 1) * 2);
        trail[0] = smooth[0];
        trail[1] = height - smooth[1];
        count = Math.min(count + 1, length);
      }
    }

    presence += ((active ? 1 : 0) - presence) * (1 - Math.exp(-(active ? 8 : 3) * dt));
    if (presence < 0.002) presence = 0;
    if (presence > 0.998) presence = 1;

    // Faded out: reset and stop drawing until the mouse comes back
    if (!active && presence === 0) {
      smooth[0] = smooth[1] = -9999;
      count = 0;
      trail.fill(-9999);
      host.classList.remove("is-glass-active");
      frame = 0;
      last = 0;
      return;
    }

    let cx = 0, cy = 0, total = 0, minX = 1e9, minY = 1e9, maxX = -1e9, maxY = -1e9, maxR = 0;
    const span = 1 / Math.max(count - 1, 1);
    for (let i = 0; i < MAX_TRAIL; i++) {
      if (i < count) {
        const w = Math.pow(Math.max(1 - i * span, 0.001), SETTINGS.tailFade);
        const r = SETTINGS.blobSize * presence * w;
        radii[i] = r;
        const x = trail[i * 2] / width;
        const y = trail[i * 2 + 1] / height;
        cx += x * w;
        cy += y * w;
        total += w;
        minX = Math.min(minX, x);
        maxX = Math.max(maxX, x);
        minY = Math.min(minY, y);
        maxY = Math.max(maxY, y);
        maxR = Math.max(maxR, r);
      } else {
        radii[i] = 0;
      }
    }
    if (total > 0) {
      cx /= total;
      cy /= total;
    } else {
      cx = cy = 0.5;
    }

    const aspect = width / height;
    const margin = (SETTINGS.warpAmount > 0 ? 0.06 : 0) + SETTINGS.blurSpread * Math.max(1 / width, 1 / height) * 5;
    const padX = (maxR * 12) / aspect + margin;
    const padY = maxR * 12 + margin;

    gl.uniform2f(u.uViewport, width, height);
    gl.uniform2f(u.uInvViewport, 1 / width, 1 / height);
    gl.uniform1f(u.uImgRatio, imgRatio);
    gl.uniform2fv(u.uTrail, trail);
    gl.uniform1fv(u.uRadii, radii);
    gl.uniform1i(u.uTrailCount, count);
    gl.uniform1f(u.uPresence, presence);
    gl.uniform1f(u.uThreshold, SETTINGS.threshold);
    gl.uniform1f(u.uRefract, SETTINGS.refraction);
    gl.uniform1f(u.uSpread, SETTINGS.blurSpread);
    gl.uniform1f(u.uRim, SETTINGS.borderGlow);
    gl.uniform1f(u.uSpec, SETTINGS.specularGain);
    gl.uniform2f(u.uBlobCenter, cx, cy);
    gl.uniform1f(u.uWarp, SETTINGS.warpAmount);
    gl.uniform1f(u.uWarpScale, SETTINGS.warpScale);
    gl.uniform1f(u.uTime, (now - startTime) / 1000);
    if (count > 0 && presence > 0) {
      gl.uniform2f(u.uBoundsMin, Math.max(0, minX - padX), Math.max(0, minY - padY));
      gl.uniform2f(u.uBoundsMax, Math.min(1, maxX + padX), Math.min(1, maxY + padY));
    } else {
      gl.uniform2f(u.uBoundsMin, 2, 2);
      gl.uniform2f(u.uBoundsMax, -1, -1);
    }
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    host.classList.add("is-glass-active");
    frame = requestAnimationFrame(draw);
  };

  host.addEventListener("pointermove", (event) => {
    if (event.pointerType !== "mouse" || !ready) return;
    target[0] = event.clientX - rect.left;
    target[1] = event.clientY - rect.top;
    if (!frame) frame = requestAnimationFrame(draw);
  });
  host.addEventListener("pointerleave", () => {
    target[0] = target[1] = -9999;
  });
}

// Mouse only, so touch screens skip the WebGL setup and its extra images.
// It waits for the page to load so the hero image shows first.
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const hasMouse = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

if (!reduceMotion && hasMouse) {
  const start = () => document.querySelectorAll("[data-glass-cursor]").forEach(startGlassCursor);
  if (document.readyState === "complete") start();
  else window.addEventListener("load", start, { once: true });
}
