// Photo crop tool: shows the whole photo with a crop box in the card's photo
// shape (4:5 or square, round for circle/oval). Drag the box to move it, drag
// its corner (or scroll) to resize. Returns the cropped image.
import { SHAPES } from "./photoshape.js";

let dlg;
function build() {
  dlg = document.createElement("dialog");
  dlg.id = "dlg-crop";
  dlg.className = "no-print";
  dlg.innerHTML = `
    <h2>Crop photo</h2>
    <p class="muted small">Drag the box to move it. Drag the corner, or scroll, to change its size.</p>
    <div class="crop-stage"><img alt="" draggable="false" /><div class="crop-box"><span class="crop-handle" data-h="se"></span><span class="crop-handle" data-h="nw"></span></div></div>
    <div class="row wrap crop-bar">
      <label>Shape <select class="crop-shape"></select></label>
      <button type="button" class="btn small" data-crop="full">Whole photo</button>
      <span class="spacer"></span>
      <button type="button" class="btn" data-crop="cancel">Cancel</button>
      <button type="button" class="btn primary" data-crop="apply">Apply crop</button>
    </div>`;
  document.body.appendChild(dlg);
  dlg.querySelector(".crop-shape").innerHTML = Object.entries(SHAPES)
    .map(([k, s]) => `<option value="${k}">${s.label}</option>`).join("");
}

const loadImg = (blob) => new Promise((res, rej) => {
  const i = new Image();
  i.onload = () => res(i);
  i.onerror = () => rej(new Error("Could not read photo"));
  i.src = URL.createObjectURL(blob);
});

/** Largest box with this aspect ratio, centred, a little above centre (faces sit high). */
function defaultBox(W, H, aspect) {
  let w = W, h = w / aspect;
  if (h > H) { h = H; w = h * aspect; }
  return { x: (W - w) / 2, y: (H - h) / 4, w };
}

/**
 * @param {Blob} blob  the full photo
 * @param {{shape?: string, box?: {x,y,w}}} opts  shape key from SHAPES; box in photo pixels to start from
 * @returns {Promise<null | {blob: Blob, box: {x,y,w}, shape: string}>}
 */
export async function openCrop(blob, opts = {}) {
  if (!dlg) build();
  const img = await loadImg(blob);
  const W = img.naturalWidth, H = img.naturalHeight;
  const stage = dlg.querySelector(".crop-stage"), boxEl = dlg.querySelector(".crop-box"), shapeSel = dlg.querySelector(".crop-shape");
  const view = dlg.querySelector(".crop-stage img");
  view.src = img.src;
  let shape = SHAPES[opts.shape] ? opts.shape : "portrait";
  shapeSel.value = shape;
  const aspect = () => SHAPES[shape].aspect;
  let box = opts.box ? { ...opts.box } : defaultBox(W, H, aspect());

  dlg.showModal();
  // Fit the photo in the stage.
  const maxW = Math.min(560, window.innerWidth - 80), maxH = Math.min(520, window.innerHeight - 260);
  const scale = Math.min(maxW / W, maxH / H, 1e9);
  stage.style.width = Math.round(W * scale) + "px";
  stage.style.height = Math.round(H * scale) + "px";

  const clamp = () => {
    const a = aspect();
    const maxW2 = Math.min(W, H * a);
    box.w = Math.max(Math.min(box.w, maxW2), Math.min(40, maxW2));
    const h = box.w / a;
    box.x = Math.min(Math.max(0, box.x), W - box.w);
    box.y = Math.min(Math.max(0, box.y), H - h);
  };
  const draw = () => {
    clamp();
    const h = box.w / aspect();
    Object.assign(boxEl.style, {
      left: box.x * scale + "px", top: box.y * scale + "px",
      width: box.w * scale + "px", height: h * scale + "px",
      borderRadius: SHAPES[shape].radius || "0",
    });
  };
  draw();

  // Resize around a fixed point (the opposite corner, or the centre when scrolling).
  const resizeTo = (w, ax, ay, fx, fy) => {
    const a = aspect();
    box.w = w;
    box.x = ax - fx * w;
    box.y = ay - fy * (w / a);
    draw();
  };

  let drag = null;
  const onDown = (e) => {
    const handle = e.target.dataset.h;
    if (!handle && e.target !== boxEl) return;
    e.preventDefault();
    const h = box.w / aspect();
    drag = { handle, px: e.clientX, py: e.clientY, box: { ...box },
      // anchor = the corner that stays still while resizing
      ax: handle === "nw" ? box.x + box.w : box.x, ay: handle === "nw" ? box.y + h : box.y };
    boxEl.setPointerCapture(e.pointerId);
  };
  const onMove = (e) => {
    if (!drag) return;
    const dx = (e.clientX - drag.px) / scale, dy = (e.clientY - drag.py) / scale;
    if (!drag.handle) {
      box.x = drag.box.x + dx; box.y = drag.box.y + dy; draw();
    } else {
      const a = aspect();
      // Use whichever direction moved more, so the box follows the pointer.
      const dw = drag.handle === "se" ? Math.max(dx, dy * a) : Math.max(-dx, -dy * a);
      const w = Math.max(40, drag.box.w + dw);
      if (drag.handle === "se") resizeTo(w, drag.ax, drag.ay, 0, 0);
      else resizeTo(w, drag.ax, drag.ay, 1, 1);
    }
  };
  const onUp = () => { drag = null; };
  const onWheel = (e) => {
    e.preventDefault();
    const a = aspect(), h = box.w / a;
    const cx = box.x + box.w / 2, cy = box.y + h / 2;
    resizeTo(box.w * (1 + e.deltaY * 0.0015), cx, cy, 0.5, 0.5);
  };
  const onShape = () => {
    const a0 = aspect(), cx = box.x + box.w / 2, cy = box.y + box.w / a0 / 2;
    shape = shapeSel.value;
    resizeTo(box.w, cx, cy, 0.5, 0.5);
  };
  boxEl.addEventListener("pointerdown", onDown);
  boxEl.addEventListener("pointermove", onMove);
  boxEl.addEventListener("pointerup", onUp);
  boxEl.addEventListener("pointercancel", onUp);
  stage.addEventListener("wheel", onWheel, { passive: false });
  shapeSel.addEventListener("change", onShape);

  const result = await new Promise((resolve) => {
    const onClick = (e) => {
      const act = e.target.dataset.crop;
      if (act === "full") { box = defaultBox(W, H, aspect()); box.y = (H - box.w / aspect()) / 2; draw(); return; }
      if (act === "cancel") resolve(null);
      if (act === "apply") resolve("apply");
    };
    const onCancel = (e) => { e.preventDefault(); resolve(null); };
    dlg.addEventListener("click", onClick);
    dlg.addEventListener("cancel", onCancel);
    dlg._cleanup = () => { dlg.removeEventListener("click", onClick); dlg.removeEventListener("cancel", onCancel); };
  });
  dlg._cleanup();
  boxEl.removeEventListener("pointerdown", onDown);
  boxEl.removeEventListener("pointermove", onMove);
  boxEl.removeEventListener("pointerup", onUp);
  boxEl.removeEventListener("pointercancel", onUp);
  stage.removeEventListener("wheel", onWheel);
  shapeSel.removeEventListener("change", onShape);
  dlg.close();
  if (result !== "apply") return null;

  // Cut the box out at up to 600 px wide (enough for 300 dpi on the card).
  const a = aspect(), h = box.w / a;
  const outW = Math.round(Math.min(600, box.w)), outH = Math.round(outW / a);
  const c = document.createElement("canvas");
  c.width = outW; c.height = outH;
  const png = blob.type === "image/png" || blob.type === "image/webp";
  const ctx = c.getContext("2d");
  if (!png) { ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, outW, outH); }
  ctx.drawImage(img, box.x, box.y, box.w, h, 0, 0, outW, outH);
  const out = await new Promise((res) => c.toBlob(res, png ? "image/png" : "image/jpeg", 0.92));
  return { blob: out, box: { ...box }, shape };
}
