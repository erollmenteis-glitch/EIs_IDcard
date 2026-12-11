// Visual card designer: drag, resize and style elements on each card side.
import { SHAPES } from "./photoshape.js";
import { pairOf, pairContext } from "./family.js";
import { esc } from "./cards.js";
import { studentColor } from "./departments.js";
import {
  KINDS, tplKey, cardSize, PLACEHOLDERS, renderTemplate, fitText, defaultTemplate, newId, buildVars,
} from "./templates.js";
import { fontList } from "./fonts.js";

const $ = (s) => document.querySelector(s);
const clone = (o) => JSON.parse(JSON.stringify(o));
const PX_PER_MM = 96 / 25.4;

const SAMPLE = {
  student: { studentId: "S-0001", fullName: "Sample Student", fullNameLocal: "", department: "", grade: "Grade 5", className: "A", department2: "", grade2: "Level 3", className2: "B", gender: "Female", dob: "2016-04-12", bloodType: "O+", emergencyPhone: "012 345 678" },
  parent: { parentId: "P-0001", fullName: "Sample Parent", relationship: "Mother", phone: "012 345 678", studentIds: [] },
};
SAMPLE.family = SAMPLE.student;
SAMPLE.parent2 = SAMPLE.parent;
const SAMPLE_PARENTS = [
  { fullName: "Sample Mother", relationship: "Mother", phone: "012 345 678", vehicles: [{ type: "Car", province: "ភ្នំពេញ", plate: "2CE-8833" }, { type: "Car", province: "ប.មានជ័យ", plate: "2A-9366" }] },
  { fullName: "Sample Father", relationship: "Father", phone: "098 765 432", vehicles: [{ type: "Motorbike", province: "ភ្នំពេញ", plate: "1B-5678" }] },
];
const SAMPLE_CHILD = { studentId: "S-0001", fullName: "Sample Student", grade: "Grade 5", className: "A" };

// The sample student studies in the first two configured departments.
function sampleWithDepts(rec, s) {
  if (rec !== SAMPLE.student) return rec;
  const [d1, d2] = s.departments || [];
  return { ...rec, department: d1?.name || "", department2: d2?.name || "", ...(d2 ? {} : { grade2: "", className2: "" }) };
}

const ADDERS = {
  text: () => ({ type: "text", w: 30, h: 5, text: "New text", fontSize: 7, color: "#111111", align: "left", valign: "middle" }),
  photo: () => ({ type: "photo", w: 22, h: 27.5, borderColor: "#1d4ed8", borderWidth: 0.4, radius: 1, fill: "#eef2f7" }),
  logo: () => ({ type: "logo", w: 10, h: 10 }),
  qr: () => ({ type: "qr", w: 13, h: 13, value: "{id}" }),
  rect: () => ({ type: "rect", w: 30, h: 6, fill: "#1d4ed8" }),
  image: () => ({ type: "image", w: 20, h: 10, src: "", objectFit: "contain" }),
  children: () => ({ type: "children", w: 48, h: 30, columns: 1, max: 4, fontSize: 6, color: "#111111" }),
  parents: () => ({ type: "parents", w: 48, h: 30, columns: 1, max: 4, fontSize: 6, color: "#111111" }),
};
const TYPE_NAMES = { text: "Text", photo: "Photo", logo: "Logo", qr: "QR code", rect: "Box / line", image: "Image", children: "Children list", parents: "Parents list" };

export function initDesigner(api) {
  // api: { state, saveTemplate(key, tpl), toast(msg, err) }
  const d = {
    type: "student", side: "front", tpl: null, key: "", sel: null, dirty: false, zoom: 2.2, drag: null, history: [],
  };
  const st = () => api.state;
  const isParent = () => d.type === "parent" || d.type === "parent2";
  const orientation = () => st().settings.orientation === "landscape" ? "landscape" : "portrait";

  /* ---------- loading ---------- */
  function load(type, side) {
    if (d.dirty && !confirm("You have unsaved changes to this design. Discard them?")) return false;
    d.type = type; d.side = side;
    d.key = tplKey(type, side, orientation());
    const saved = st().templates[d.key];
    d.tpl = saved ? clone(saved) : defaultTemplate(type, side, orientation(), st().settings);
    d.sel = null; d.dirty = false; d.history = [];
    document.querySelectorAll("#d-kind button").forEach((b) => b.classList.toggle("active", b.dataset.kind === `${type}_${side}`));
    $("#d-enabled").checked = !!d.tpl.enabled;
    $("#d-bgcolor").value = d.tpl.bgColor || "#ffffff";
    $("#d-orient").textContent = `${orientation()} (change in Settings)`;
    fillSamples();
    fillFieldList();
    loadSampleAndRender();
    return true;
  }

  function fillSamples() {
    let list = isParent() ? st().parents : st().students;
    if (d.type === "parent2") {
      const paired = list.filter((p) => pairOf(p, st().parents, st().settings)?.first === p);
      if (paired.length) list = paired;
    }
    const cur = $("#d-sample").value;
    $("#d-sample").innerHTML = `<option value="">Sample data</option>` +
      list.slice(0, 200).map((r) => `<option value="${esc(r._id)}">${esc(r.fullName)} (${esc(r.studentId || r.parentId)})</option>`).join("");
    if (list.some((r) => r._id === cur)) $("#d-sample").value = cur;
  }

  function fillFieldList() {
    const keys = [...PLACEHOLDERS[d.type], ...PLACEHOLDERS.common];
    $("#d-field").innerHTML = keys.map((k) => `<option value="${k}">{${k}}</option>`).join("");
  }

  async function loadSampleAndRender() {
    const id = $("#d-sample").value;
    const rec = (isParent() ? st().parents : st().students).find((r) => r._id === id);
    if (rec && api.loadPhotos) await api.loadPhotos(isParent() ? "parent" : d.type, rec);
    render();
  }

  function context() {
    const s = st().settings;
    const id = $("#d-sample").value;
    const list = isParent() ? st().parents : st().students;
    const rec = list.find((r) => r._id === id) || SAMPLE[d.type];
    let children = [], parents = [];
    if (d.type === "family") {
      parents = rec === SAMPLE.family ? [] : st().parents.filter((p) => (p.studentIds || []).includes(rec._id));
      if (!parents.length) parents = SAMPLE_PARENTS;
    }
    if (isParent()) {
      children = (rec.studentIds || []).map((sid) => st().students.find((x) => x._id === sid)).filter(Boolean);
      if (!children.length) children = [SAMPLE_CHILD, { ...SAMPLE_CHILD, fullName: "Second Child", studentId: "S-0002" }];
    }
    const sample = rec === SAMPLE[d.type] ? sampleWithDepts(rec, s) : rec;
    const color = d.type === "student" ? studentColor(sample, s) : s.parentColor;
    const vars = buildVars(d.type, sample, s, d.type === "family" ? parents : children);
    let photoSources = null;
    if (isParent()) {
      const pair = rec === SAMPLE[d.type]
        ? (() => { const f = { ...rec, fullName: "Sample Father", relationship: "Father" }, m = { ...rec, parentId: "P-0002", fullName: "Sample Mother", relationship: "Mother" };
            return { first: f, second: m, father: f, mother: m }; })()
        : pairOf(rec, st().parents, s);
      if (pair && rec !== SAMPLE[d.type]) {
        for (const p of [pair.first, pair.second]) if (!p.photoUrl && api.loadPhotos) api.loadPhotos("parent", p).then(() => p.photoUrl && render());
      }
      const pc = pairContext(rec, pair);
      Object.assign(vars, pc.vars);
      photoSources = pc.photoSources;
    }
    return { vars, photoUrl: rec.photoUrl, photoAdj: rec.photoAdj, photoSources,
      logoUrl: s.logoUrl, children, parents, color, settings: s };
  }

  /* ---------- rendering ---------- */
  // On narrow screens, shrink the canvas so the whole card fits (until the user moves the zoom slider).
  function fitZoom() {
    if (d.userZoom) return;
    const wrap = $(".d-stage-wrap");
    if (!wrap || !wrap.clientWidth) return;
    const { w } = cardSize(orientation());
    const cs = getComputedStyle(wrap);
    const avail = wrap.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    const z = Math.max(0.6, Math.min(2.2, Math.floor((avail / (w * PX_PER_MM)) * 20) / 20));
    if (z !== d.zoom) { d.zoom = z; $("#d-zoom").value = z; }
  }
  let fitTimer;
  window.addEventListener("resize", () => {
    clearTimeout(fitTimer);
    fitTimer = setTimeout(() => { if (d.tpl && $("#tab-designer") && !$("#tab-designer").classList.contains("hidden")) { const z = d.zoom; fitZoom(); if (z !== d.zoom) render(); } }, 150);
  });

  function render() {
    fitZoom();
    const { w, h } = cardSize(orientation());
    const html = renderTemplate(d.tpl, orientation(), d.type, context(), true);
    const stage = $("#d-stage");
    stage.style.width = `${w * PX_PER_MM * d.zoom}px`;
    stage.style.height = `${h * PX_PER_MM * d.zoom}px`;
    stage.innerHTML = `<div class="d-scale" style="transform:scale(${d.zoom})">${html}</div>`;
    const card = stage.querySelector(".card");
    if ($("#d-grid").checked) card.classList.add("d-gridlines");
    const e = selected();
    if (e) {
      card.insertAdjacentHTML("beforeend",
        `<div class="d-sel" style="left:${e.x}mm;top:${e.y}mm;width:${e.w}mm;height:${e.h}mm"><div class="d-handle" data-handle="1"></div></div>`);
    }
    fitText(card);
    renderLayers();
    if (!d.drag) renderProps();
    $("#d-dirty").classList.toggle("hidden", !d.dirty);
  }

  function renderLayers() {
    $("#d-layers").innerHTML = d.tpl.elements.map((e, i) => `
      <div class="layer${e.id === d.sel ? " active" : ""}" data-id="${esc(e.id)}">
        <span>${TYPE_NAMES[e.type]}</span>
        <small>${esc(e.type === "text" ? e.text : e.type === "qr" ? e.value : "").slice(0, 26)}</small>
      </div>`).reverse().join("");
  }

  const selected = () => d.tpl.elements.find((e) => e.id === d.sel);

  function change(mutator, { rerenderProps = false } = {}) {
    d.history.push(JSON.stringify(d.tpl));
    if (d.history.length > 50) d.history.shift();
    mutator();
    d.dirty = true;
    if (rerenderProps) render();
    else { const keep = d.drag; d.drag = d.drag || "props"; render(); d.drag = keep; }
  }

  /* ---------- properties panel ---------- */
  const F = {
    pos: [["x", "X (mm)", "num"], ["y", "Y (mm)", "num"], ["w", "Width (mm)", "num"], ["h", "Height (mm)", "num"], ["rotate", "Rotate (°)", "num"]],
    text: [["text", "Text — use {placeholders}", "area"], ["font", "Font", "font"], ["fontSize", "Size (pt)", "num"],
      ["color", "Colour", "color"], ["bold", "Bold", "check"], ["italic", "Italic", "check"], ["upper", "UPPERCASE", "check"],
      ["fit", "Shrink to fit", "check"], ["align", "Align", ["left", "center", "right"]], ["valign", "Vertical", ["top", "middle", "bottom"]],
      ["letterSpacing", "Letter spacing (mm)", "num"], ["lineHeight", "Line height", "num"]],
    box: [["fill", "Fill colour", "fill"], ["borderColor", "Border colour", "color"], ["borderWidth", "Border (mm)", "num"],
      ["radius", "Corner radius (mm)", "num"], ["opacity", "Opacity (0–1)", "num"]],
    photo: [["source", "Whose photo", "source"], ["shape", "Shape", "shape"], ["objectFit", "Photo fit", ["cover", "contain"]]],
    image: [["src", "Image", "upload"], ["objectFit", "Fit", ["contain", "cover"]]],
    qr: [["value", "QR content — e.g. {id}", "text"]],
    children: [["columns", "Columns", "num"], ["max", "Max children", "num"], ["fontSize", "Size (pt)", "num"], ["color", "Colour", "color"]],
    parents: [["columns", "Columns", "num"], ["max", "Max parents", "num"], ["fontSize", "Size (pt)", "num"], ["color", "Colour", "color"]],
  };
  const groupsFor = (t) => ({
    text: ["pos", "text", "box"], rect: ["pos", "box"], photo: ["pos", "photo", "box"], logo: ["pos", "box"],
    image: ["pos", "image", "box"], qr: ["pos", "qr", "box"], children: ["pos", "children", "box"], parents: ["pos", "parents", "box"],
  }[t]);

  function field([key, label, kind], e) {
    const v = e[key] ?? "";
    const id = `p-${key}`;
    if (kind === "check") return `<label class="check"><input type="checkbox" data-k="${key}" ${v ? "checked" : ""}/> ${label}</label>`;
    if (kind === "area") return `<label>${label}<textarea data-k="${key}" rows="3">${esc(v)}</textarea></label>`;
    if (kind === "num") return `<label>${label}<input type="number" step="0.1" data-k="${key}" value="${esc(v)}"/></label>`;
    if (kind === "color") return `<label>${label}<input type="color" data-k="${key}" value="${esc(v || "#000000")}"/></label>`;
    if (kind === "fill") return `<label>${label}<span class="row"><input type="color" data-k="${key}" value="${esc(v || "#ffffff")}" ${v ? "" : "disabled"}/>
      <label class="check"><input type="checkbox" data-nofill="1" ${v ? "" : "checked"}/> none</label></span></label>`;
    if (kind === "font") return `<label>${label}<select data-k="${key}">${[...fontList(), ...(v && !fontList().some(([f]) => f === v) ? [[v, "Current font"]] : [])].map(([f, n]) => `<option value="${esc(f)}" ${f === v ? "selected" : ""}>${esc(n)}</option>`).join("")}</select></label>`;
    if (kind === "source") return `<label>${label}<select data-k="${key}">${[["", "This card's person"], ["parent1", "Parent 1 (parent card)"], ["parent2", "Parent 2 (parent card)"], ["father", "Father (parent card)"], ["mother", "Mother (parent card)"]]
      .map(([k, n]) => `<option value="${k}" ${k === (v || "") ? "selected" : ""}>${n}</option>`).join("")}</select></label>`;
    if (kind === "shape") return `<label>${label}<select data-k="${key}"><option value="">Box (use corner radius)</option>${Object.entries(SHAPES)
      .map(([k, x]) => `<option value="${k}" ${k === v ? "selected" : ""}>${esc(x.label)}</option>`).join("")}</select></label>`;
    if (kind === "upload") return `<label>${label}<input type="file" accept="image/*" data-upload="${key}"/></label>`;
    if (Array.isArray(kind)) return `<label>${label}<select data-k="${key}">${kind.map((o) => `<option ${o === v ? "selected" : ""}>${o}</option>`).join("")}</select></label>`;
    return `<label>${label}<input data-k="${key}" value="${esc(v)}" id="${id}"/></label>`;
  }

  function renderProps() {
    const e = selected();
    const p = $("#d-props");
    if (!e) {
      p.innerHTML = `<p class="muted">Click an element on the card to edit it.</p>
        <h4>Placeholders</h4><p class="muted small">Type these in a text element. Rows whose placeholders are all empty are hidden.</p>
        <div class="ph-list">${[...PLACEHOLDERS[d.type], ...PLACEHOLDERS.common].map((k) => `<code>{${k}}</code>`).join(" ")}</div>`;
      return;
    }
    p.innerHTML = `<h3>${TYPE_NAMES[e.type]}</h3>` +
      groupsFor(e.type).map((g) => `<fieldset><legend>${{ pos: "Position", text: "Text", box: "Box", photo: "Photo", image: "Image", qr: "QR code", children: "Children", parents: "Parents" }[g]}</legend>
        <div class="props-grid">${F[g].map((f) => field(f, e)).join("")}</div></fieldset>`).join("") +
      `<div class="row wrap">
        <button class="btn small" data-op="front">Bring forward</button>
        <button class="btn small" data-op="back">Send backward</button>
        <button class="btn small" data-op="dup">Duplicate</button>
        <button class="btn small" data-op="center">Centre horizontally</button>
        <button class="btn small danger" data-op="del">Delete</button>
      </div>`;
  }

  $("#d-props").addEventListener("input", (ev) => {
    const t = ev.target, e = selected();
    if (!e) return;
    if (t.dataset.nofill) {
      const color = t.closest(".row").querySelector("input[type=color]");
      color.disabled = t.checked;
      change(() => { e.fill = t.checked ? "" : color.value; });
      return;
    }
    const k = t.dataset.k;
    if (!k) return;
    let v = t.type === "checkbox" ? t.checked : t.value;
    if (t.type === "number") v = v === "" ? "" : +v;
    if (k === "shape" && SHAPES[v]) {
      // Square shapes get a square frame; portrait and oval a 4:5 frame.
      change(() => { e.shape = v; e.h = round(e.w / SHAPES[v].aspect); }, { rerenderProps: true });
      return;
    }
    change(() => { e[k] = v; });
  });

  $("#d-props").addEventListener("change", async (ev) => {
    const t = ev.target;
    if (!t.dataset.upload) return;
    const file = t.files[0], e = selected();
    if (!file || !e) return;
    const url = await fileToDataUrl(file, 800, file.type === "image/png" ? "image/png" : "image/jpeg");
    change(() => { e[t.dataset.upload] = url; }, { rerenderProps: true });
  });

  $("#d-props").addEventListener("click", (ev) => {
    const op = ev.target.dataset.op, e = selected();
    if (!op || !e) return;
    const els = d.tpl.elements, i = els.indexOf(e);
    change(() => {
      if (op === "del") { els.splice(i, 1); d.sel = null; }
      if (op === "dup") { const c = { ...clone(e), id: newId(), x: e.x + 2, y: e.y + 2 }; els.splice(i + 1, 0, c); d.sel = c.id; }
      if (op === "front" && i < els.length - 1) [els[i], els[i + 1]] = [els[i + 1], els[i]];
      if (op === "back" && i > 0) [els[i], els[i - 1]] = [els[i - 1], els[i]];
      if (op === "center") e.x = round((cardSize(orientation()).w - e.w) / 2);
    }, { rerenderProps: true });
  });

  /* ---------- drag & resize on the stage ---------- */
  const round = (v, step = 0.1) => +(Math.round(v / step) * step).toFixed(2);

  $("#d-stage").addEventListener("pointerdown", (ev) => {
    const handle = ev.target.closest("[data-handle]");
    const elNode = ev.target.closest("[data-el]");
    if (!handle && !elNode) { d.sel = null; render(); return; }
    if (elNode) d.sel = elNode.dataset.el;
    const e = selected();
    if (!e) return;
    ev.preventDefault();
    $("#d-stage").setPointerCapture(ev.pointerId);
    d.history.push(JSON.stringify(d.tpl));
    d.drag = { mode: handle ? "resize" : "move", sx: ev.clientX, sy: ev.clientY, x: e.x, y: e.y, w: e.w, h: e.h, moved: false };
    render();
  });

  $("#d-stage").addEventListener("pointermove", (ev) => {
    const g = d.drag;
    if (!g || g === "props") return;
    const e = selected();
    const k = PX_PER_MM * d.zoom;
    const dx = (ev.clientX - g.sx) / k, dy = (ev.clientY - g.sy) / k;
    if (!g.moved && Math.abs(dx) + Math.abs(dy) < 0.3) return;
    g.moved = true;
    const step = ev.altKey ? 0.1 : 0.5;
    if (g.mode === "move") { e.x = round(round(g.x + dx, step), 0.1); e.y = round(round(g.y + dy, step), 0.1); }
    else { e.w = Math.max(1, round(g.w + dx, step)); e.h = Math.max(0.2, round(g.h + dy, step)); }
    d.dirty = true;
    render();
  });

  const endDrag = () => {
    if (!d.drag || d.drag === "props") return;
    if (!d.drag.moved) d.history.pop();
    d.drag = null;
    render();
  };
  $("#d-stage").addEventListener("pointerup", endDrag);
  $("#d-stage").addEventListener("pointercancel", endDrag);

  document.addEventListener("keydown", (ev) => {
    if ($("#tab-designer").classList.contains("hidden")) return;
    if (/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName)) return;
    if ((ev.ctrlKey || ev.metaKey) && ev.key === "z") { ev.preventDefault(); undo(); return; }
    const e = selected();
    if (!e) return;
    const step = ev.shiftKey ? 1 : 0.1;
    const moves = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] };
    if (moves[ev.key]) {
      ev.preventDefault();
      change(() => { e.x = round(e.x + moves[ev.key][0]); e.y = round(e.y + moves[ev.key][1]); }, { rerenderProps: true });
    } else if (ev.key === "Delete" || ev.key === "Backspace") {
      ev.preventDefault();
      change(() => { d.tpl.elements = d.tpl.elements.filter((x) => x !== e); d.sel = null; }, { rerenderProps: true });
    }
  });

  function undo() {
    const prev = d.history.pop();
    if (!prev) return;
    d.tpl = JSON.parse(prev);
    if (!selected()) d.sel = null;
    d.dirty = true;
    render();
  }

  /* ---------- left panel ---------- */
  $("#d-kind").addEventListener("click", (ev) => {
    const b = ev.target.closest("button[data-kind]");
    if (!b) return;
    const [type, side] = b.dataset.kind.split("_");
    load(type, side);
  });

  $("#d-layers").addEventListener("click", (ev) => {
    const l = ev.target.closest("[data-id]");
    if (!l) return;
    d.sel = l.dataset.id;
    render();
  });

  document.querySelector(".d-add").addEventListener("click", (ev) => {
    const kind = ev.target.dataset.add;
    if (!kind) return;
    const { w, h } = cardSize(orientation());
    let el;
    if (kind === "field") el = { ...ADDERS.text(), text: `{${$("#d-field").value}}` };
    else el = ADDERS[kind]();
    el.id = newId();
    el.x = round(Math.max(0, (w - el.w) / 2));
    el.y = round(Math.max(0, (h - el.h) / 2));
    change(() => { d.tpl.elements.push(el); d.sel = el.id; }, { rerenderProps: true });
  });

  $("#d-sample").addEventListener("change", loadSampleAndRender);
  $("#d-grid").addEventListener("change", render);
  $("#d-zoom").addEventListener("input", (ev) => { d.userZoom = true; d.zoom = +ev.target.value; render(); });
  $("#d-enabled").addEventListener("change", (ev) => change(() => { d.tpl.enabled = ev.target.checked; }));
  $("#d-bgcolor").addEventListener("input", (ev) => change(() => { d.tpl.bgColor = ev.target.value; }));
  $("#d-bgimage").addEventListener("change", async (ev) => {
    const file = ev.target.files[0];
    if (!file) return;
    const { w, h } = cardSize(orientation());
    // 300 dpi at card size, cropped to the card's shape.
    const url = await fileToDataUrl(file, null, "image/jpeg", [Math.round(w / 25.4 * 300), Math.round(h / 25.4 * 300)]);
    ev.target.value = "";
    change(() => { d.tpl.bgImage = url; });
  });
  $("#d-bgclear").addEventListener("click", () => change(() => { d.tpl.bgImage = ""; }));
  $("#d-undo").addEventListener("click", undo);
  $("#d-reset").addEventListener("click", () => {
    if (!confirm("Replace this side with the default layout? (Background is kept.)")) return;
    const def = defaultTemplate(d.type, d.side, orientation(), st().settings);
    change(() => { d.tpl.elements = def.elements; d.sel = null; }, { rerenderProps: true });
  });
  $("#d-blank").addEventListener("click", () => {
    if (!confirm("Remove all elements from this side?")) return;
    change(() => { d.tpl.elements = []; d.sel = null; }, { rerenderProps: true });
  });
  $("#d-save").addEventListener("click", async () => {
    const size = JSON.stringify(d.tpl).length;
    if (size > 950000) return api.toast(`Design is too large (${Math.round(size / 1024)} KB). Use smaller background/images.`, true);
    try {
      await api.saveTemplate(d.key, d.tpl);
      d.dirty = false;
      render();
      api.toast(d.tpl.enabled ? "Design saved and in use." : "Design saved (not in use: tick “Use this design when printing”).");
    } catch (err) {
      api.toast("Save failed: " + err.message, true);
    }
  });

  return {
    open() { if (!d.tpl || d.key !== tplKey(d.type, d.side, orientation())) { d.dirty = false; load(d.type, d.side); } else { fillSamples(); loadSampleAndRender(); } },
  };
}

/* Read an image file into a data URL, scaled to maxSide or cropped to exact [w,h]. */
export function fileToDataUrl(file, maxSide, type = "image/jpeg", exact = null) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const c = document.createElement("canvas");
      const ctx = c.getContext("2d");
      if (exact) {
        const [w, h] = exact;
        c.width = w; c.height = h;
        const s = Math.max(w / img.width, h / img.height);
        const sw = w / s, sh = h / s;
        ctx.drawImage(img, (img.width - sw) / 2, (img.height - sh) / 2, sw, sh, 0, 0, w, h);
      } else {
        const s = Math.min(1, maxSide / Math.max(img.width, img.height));
        c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
        ctx.drawImage(img, 0, 0, c.width, c.height);
      }
      resolve(c.toDataURL(type, 0.85));
    };
    img.onerror = () => reject(new Error("Could not read image"));
    img.src = URL.createObjectURL(file);
  });
}
