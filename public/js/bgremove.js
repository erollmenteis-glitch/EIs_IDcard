// Photo background removal, done entirely in the browser with MediaPipe
// image segmentation (no photo leaves the computer). The library, WebAssembly
// runtime and models are bundled under /vendor/mediapipe.

import { FilesetResolver, ImageSegmenter } from "../vendor/mediapipe/vision_bundle.mjs";

const BASE = new URL("../vendor/mediapipe/", import.meta.url).href;
const MODELS = {
  // 16 MB (downloaded once, then cached by the browser). Separates hair, face,
  // body and clothes from the background, which gives clean hair edges.
  quality: { file: "selfie_multiclass_256x256.tflite", bgIndex: 0, invert: false },
};
const cache = {};

async function segmenter(kind) {
  if (!cache[kind]) {
    cache[kind] = (async () => {
      const fileset = await FilesetResolver.forVisionTasks(BASE + "wasm");
      return ImageSegmenter.createFromOptions(fileset, {
        baseOptions: { modelAssetPath: BASE + MODELS[kind].file, delegate: "CPU" },
        runningMode: "IMAGE",
        outputCategoryMask: false,
        outputConfidenceMasks: true,
      });
    })();
    cache[kind].catch(() => delete cache[kind]);
  }
  return cache[kind];
}

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Could not read image"));
    img.src = src instanceof Blob ? URL.createObjectURL(src) : src;
  });
}

/**
 * Remove the background of a portrait photo.
 * @param {Blob|string} input  image blob or URL
 * @param {object} opt
 *   bg:      '#rrggbb' to fill, or 'transparent' (PNG output)
 *   feather: edge softness in px (default 1.5)
 *   threshold: 0..1, how strict the person mask is (default 0.5)
 * @returns {Promise<Blob>}
 */
export async function removeBackground(input, opt = {}) {
  const { bg = "#ffffff", model = "quality", feather = 1.5, threshold = 0.5 } = opt;
  const img = await loadImage(input);
  const w = img.naturalWidth, h = img.naturalHeight;

  const seg = await segmenter(model);
  const result = seg.segment(img);
  const m = MODELS[model];
  const mask = result.confidenceMasks[m.bgIndex];
  const conf = mask.getAsFloat32Array();
  const mw = mask.width, mh = mask.height;

  // Person-ness (0..1) → alpha, with a soft ramp around the threshold.
  const alpha = new ImageData(mw, mh);
  const lo = threshold - 0.25, hi = threshold + 0.25;
  for (let i = 0; i < conf.length; i++) {
    const p = m.invert ? conf[i] : 1 - conf[i];
    const a = Math.min(1, Math.max(0, (p - lo) / (hi - lo)));
    alpha.data[i * 4 + 3] = Math.round(a * 255);
  }
  result.close();
  keepLargestRegion(alpha.data, mw, mh);

  const maskSmall = document.createElement("canvas");
  maskSmall.width = mw; maskSmall.height = mh;
  maskSmall.getContext("2d").putImageData(alpha, 0, 0);

  // Upscale the mask to photo size and soften the edge.
  const maskFull = document.createElement("canvas");
  maskFull.width = w; maskFull.height = h;
  const mctx = maskFull.getContext("2d");
  mctx.imageSmoothingQuality = "high";
  if (feather > 0) mctx.filter = `blur(${feather}px)`;
  mctx.drawImage(maskSmall, 0, 0, w, h);

  // Cut the person out.
  const person = document.createElement("canvas");
  person.width = w; person.height = h;
  const pctx = person.getContext("2d");
  pctx.drawImage(img, 0, 0, w, h);
  pctx.globalCompositeOperation = "destination-in";
  pctx.drawImage(maskFull, 0, 0);

  const out = document.createElement("canvas");
  out.width = w; out.height = h;
  const octx = out.getContext("2d");
  const transparent = bg === "transparent";
  if (!transparent) { octx.fillStyle = bg; octx.fillRect(0, 0, w, h); }
  octx.drawImage(person, 0, 0);

  return new Promise((resolve, reject) =>
    out.toBlob((b) => (b ? resolve(b) : reject(new Error("export failed"))),
      transparent ? "image/png" : "image/jpeg", 0.92));
}

// Drop specks the model mistakes for a person (objects in the background):
// keep only the largest connected region of the mask.
function keepLargestRegion(px, w, h) {
  const MIN = 12; // low, so a region's soft edge belongs to it
  const label = new Int32Array(w * h);
  const sizes = [0];
  const stack = [];
  for (let start = 0; start < w * h; start++) {
    if (label[start] || px[start * 4 + 3] < MIN) continue;
    const id = sizes.length;
    let size = 0;
    label[start] = id;
    stack.push(start);
    while (stack.length) {
      const i = stack.pop();
      size++;
      const x = i % w, y = (i / w) | 0;
      for (const n of [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, y > 0 ? i - w : -1, y < h - 1 ? i + w : -1]) {
        if (n >= 0 && !label[n] && px[n * 4 + 3] >= MIN) { label[n] = id; stack.push(n); }
      }
    }
    sizes.push(size);
  }
  const keep = sizes.indexOf(Math.max(...sizes));
  for (let i = 0; i < w * h; i++) {
    if (label[i] !== keep) px[i * 4 + 3] = 0;
  }
}

/** Start downloading the model early (e.g. when a photo dialog opens). */
export function preload(model = "quality") {
  segmenter(model).catch(() => {});
}
