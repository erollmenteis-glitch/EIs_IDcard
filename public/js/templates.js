import { plateLines } from "./vehicles.js";
// Custom card templates made in the Designer.
//
// A template is stored in Firestore at templates/{type}_{side}_{orientation}:
//   { enabled, bgColor, bgImage (data URL), elements: [ ... ] }
// Every element is positioned in millimetres on the card:
//   { id, type, x, y, w, h, ...style }
// type: text | photo | logo | qr | rect | image | children
// Text may contain {placeholders} that are filled from the record and settings.

import { shapeOf, adjStyle, elementRadius } from "./photoshape.js";
import { esc, fmtDate, qrSvg, CARD_W, CARD_H, guardianList } from "./cards.js";
import { studies, studySummary } from "./departments.js";

export const KINDS = [
  ["student", "front"], ["student", "back"], ["parent", "front"], ["parent", "back"], ["family", "front"], ["family", "back"], ["parent2", "front"],
];
export const tplKey = (type, side, orientation) => `${type}_${side}_${orientation === "landscape" ? "landscape" : "portrait"}`;
export const cardSize = (orientation) => orientation === "landscape" ? { w: CARD_W, h: CARD_H } : { w: CARD_H, h: CARD_W };

export const PLACEHOLDERS = {
  student: ["fullName", "fullNameLocal", "studentId", "study1", "study2", "studies",
    "department", "departmentLocal", "grade", "className", "gradeClass",
    "department2", "department2Local", "grade2", "className2", "gradeClass2",
    "gender", "dob", "bloodType", "emergencyPhone", "phone2", "validUntil"],
  parent: ["fullName", "fullNameLocal", "parentId", "relationship", "phone", "phone2", "plates", "transport", "plateNumber", "transportPlate", "validUntil", "childrenNames",
    "fatherName", "fatherNameLocal", "fatherPhone", "fatherId", "motherName", "motherNameLocal", "motherPhone", "motherId",
    "parent1Name", "parent1NameLocal", "parent1Phone", "parent1Id", "parent1Relation",
    "parent2Name", "parent2NameLocal", "parent2Phone", "parent2Id", "parent2Relation",
    "parent1Transport", "parent2Transport", "vehicles", "plates"],
  get family() { return [...this.student, "parentNames"]; },
  get parent2() { return this.parent; },
  common: ["schoolName", "schoolNameLocal", "address", "schoolPhone", "website", "contact", "academicYear", "signatory", "backText"],
};

export const FONTS = [
  ["", "Default (Segoe UI / Arial)"],
  ["Arial, Helvetica, sans-serif", "Arial"],
  ["'Times New Roman', Times, serif", "Times New Roman"],
  ["Georgia, serif", "Georgia"],
  ["Verdana, sans-serif", "Verdana"],
  ["Tahoma, sans-serif", "Tahoma"],
  ["'Trebuchet MS', sans-serif", "Trebuchet MS"],
  ["Impact, sans-serif", "Impact"],
  ["'Courier New', monospace", "Courier New"],
  ["'Khmer OS Battambang', 'Noto Sans Khmer', sans-serif", "Khmer (Battambang / Noto)"],
];

/* ---------------- placeholder values ---------------- */

// {study1} = "KH: Grade 5 / A", {study2} = second department, {studies} = both on one line.
function studyVars(rec, s) {
  const [a = {}, b = {}] = studies(rec, s);
  return {
    study1: a.text, study2: b.text, studies: studySummary(rec, s),
    department: a.department, departmentLocal: a.departmentLocal, grade: a.grade, className: a.className, gradeClass: a.gradeClass,
    department2: b.department, department2Local: b.departmentLocal, grade2: b.grade, className2: b.className, gradeClass2: b.gradeClass,
  };
}

export function buildVars(type, rec, s, children = []) {
  const v = {
    schoolName: s.schoolName, schoolNameLocal: s.schoolNameLocal, address: s.address,
    schoolPhone: s.phone, website: s.website, academicYear: s.academicYear, signatory: s.signatory || "Principal",
    contact: [s.address, s.phone, s.website].filter(Boolean).join(" • "),
    fullName: rec.fullName, fullNameLocal: rec.fullNameLocal, phone2: rec.phone2,
    validUntil: fmtDate(rec.validUntil || s.defaultValidUntil),
  };
  if (type === "student" || type === "family") {
    Object.assign(v, {
      studentId: rec.studentId,
      ...studyVars(rec, s),
      gender: rec.gender, dob: fmtDate(rec.dob), bloodType: rec.bloodType, emergencyPhone: rec.emergencyPhone,
      backText: s.studentBackText || "This card is the property of the school. If found, please return it to the school office.",
      id: rec.studentId,
    });
  } else {
    Object.assign(v, {
      parentId: rec.parentId, relationship: rec.relationship, phone: rec.phone,
      transport: rec.transport, plateNumber: plateLines(rec).join(" • "), transportPlate: plateLines(rec).join(" • "),
      plates: plateLines(rec).join("\n"),
      childrenNames: children.map((c) => c.fullName).join(", "),
      backText: s.parentBackText || "Please present this card when picking up your child. Report lost cards to the school office immediately.",
      id: rec.parentId,
    });
  }
  if (type === "family") {
    // On a family card `children` holds the student's parents.
    Object.assign(v, {
      parentNames: children.map((p) => p.fullName).join(", "),
      backText: s.parentBackText || "Please present this card when picking up your child. Report lost cards to the school office immediately.",
    });
  }
  return v;
}

// Fill {placeholders}. Returns null when the text has placeholders and all are empty
// (so optional rows like "Blood: {bloodType}" disappear when there is no value).
export function fill(text, vars) {
  let any = false, filled = false;
  const out = String(text ?? "").replace(/\{(\w+)\}/g, (_, k) => {
    any = true;
    const val = vars[k];
    if (val !== undefined && val !== null && String(val) !== "") { filled = true; return String(val); }
    return "";
  });
  return any && !filled ? null : out;
}

/* ---------------- rendering ---------------- */

const mm = (v) => `${+v || 0}mm`;

function boxStyle(e) {
  const st = [
    `left:${mm(e.x)}`, `top:${mm(e.y)}`, `width:${mm(e.w)}`, `height:${mm(e.h)}`,
  ];
  if (e.fill) st.push(`background:${e.fill}`);
  if (+e.borderWidth) st.push(`border:${mm(e.borderWidth)} solid ${e.borderColor || "#000"}`);
  if (+e.radius) st.push(`border-radius:${mm(e.radius)}`);
  if (e.opacity !== undefined && e.opacity !== "" && +e.opacity < 1) st.push(`opacity:${+e.opacity}`);
  if (+e.rotate) st.push(`transform:rotate(${+e.rotate}deg)`);
  return st.join(";");
}

function textStyle(e) {
  const st = [
    `font-size:${+e.fontSize || 7}pt`,
    `color:${e.color || "#111"}`,
    `font-weight:${e.bold ? 700 : 400}`,
    `justify-content:${{ left: "flex-start", center: "center", right: "flex-end" }[e.align || "left"]}`,
    `text-align:${e.align || "left"}`,
    `align-items:${{ top: "flex-start", middle: "center", bottom: "flex-end" }[e.valign || "middle"]}`,
  ];
  if (e.font) st.push(`font-family:"Card Khmer",${e.font}`);
  if (e.italic) st.push("font-style:italic");
  if (e.upper) st.push("text-transform:uppercase");
  if (+e.letterSpacing) st.push(`letter-spacing:${+e.letterSpacing}mm`);
  if (+e.lineHeight) st.push(`line-height:${+e.lineHeight}`);
  return st.join(";");
}

function renderElement(e, ctx, editing) {
  const attrs = `class="el el-${e.type}${e.fit ? " el-fit" : ""}${e.wrap === false ? " el-nowrap" : ""}" ${editing ? `data-el="${esc(e.id)}"` : ""}`;
  switch (e.type) {
    case "text": {
      const t = fill(e.text, ctx.vars);
      if (t === null && !editing) return "";
      const shown = t === null ? e.text : t;
      const empty = t === null ? ' data-empty="1"' : "";
      return `<div ${attrs}${empty} data-fs="${+e.fontSize || 7}" style="${boxStyle(e)};${textStyle(e)}"><span>${esc(shown).replace(/\n/g, "<br>")}</span></div>`;
    }
    case "rect":
      return `<div ${attrs} style="${boxStyle(e)}"></div>`;
    case "photo": {
      const fit = e.objectFit || "cover";
      // source: "" = the card's person, "father" / "mother" = that parent of the pair (parent cards)
      const src = e.source ? ctx.photoSources?.[e.source] : { url: ctx.photoUrl, adj: ctx.photoAdj };
      if (e.source && !src && !editing) return "";
      const inner = src?.url
        ? `<img src="${esc(src.url)}" alt="" style="${adjStyle(src.adj, fit)}" />`
        : `<div class="el-placeholder">${e.source ? e.source.toUpperCase() : "PHOTO"}</div>`;
      const r = elementRadius(e);
      return `<div ${attrs} style="${boxStyle(e)}${r ? `;border-radius:${r}` : ""}">${inner}</div>`;
    }
    case "logo": {
      const inner = ctx.logoUrl
        ? `<img src="${esc(ctx.logoUrl)}" alt="" style="object-fit:contain" />`
        : (editing ? `<div class="el-placeholder">LOGO</div>` : "");
      return `<div ${attrs} style="${boxStyle(e)}">${inner}</div>`;
    }
    case "image": {
      const inner = e.src
        ? `<img src="${esc(e.src)}" alt="" style="object-fit:${e.objectFit || "contain"}" />`
        : `<div class="el-placeholder">IMAGE</div>`;
      return `<div ${attrs} style="${boxStyle(e)}">${inner}</div>`;
    }
    case "qr": {
      const value = fill(e.value || "{id}", ctx.vars) || "";
      return `<div ${attrs} style="${boxStyle(e)}">${value ? qrSvg(value) : (editing ? '<div class="el-placeholder">QR</div>' : "")}</div>`;
    }
    case "parents": {
      const ps = ctx.parents || [];
      const cols = +e.columns || 1;
      const list = guardianList(ps, ctx.settings || {}, +e.max || 4);
      return `<div ${attrs} style="${boxStyle(e)};font-size:${+e.fontSize || 6}pt;color:${e.color || "#111"};grid-template-columns:repeat(${cols},1fr)">${list || (editing ? '<div class="el-placeholder">PARENTS LIST</div>' : "")}</div>`;
    }
    case "children": {
      const kids = ctx.children || [];
      const cols = +e.columns || 1;
      const list = kids.slice(0, +e.max || 4).map((c) => `
        <div class="child">
          ${c.photoUrl
            ? `<div class="child-photo shape-${shapeOf(ctx.settings?.studentPhotoShape)}"><img src="${esc(c.photoUrl)}" alt="" style="${adjStyle(c.photoAdj)}" /></div>`
            : `<div class="child-photo shape-${shapeOf(ctx.settings?.studentPhotoShape)} card-photo-empty">PHOTO</div>`}
          <div><b>${esc(c.fullName)}</b><br><span>${esc([c.studentId, studySummary(c, ctx.settings || {})].filter(Boolean).join(" • "))}</span></div>
        </div>`).join("");
      return `<div ${attrs} style="${boxStyle(e)};font-size:${+e.fontSize || 6}pt;color:${e.color || "#111"};grid-template-columns:repeat(${cols},1fr)">${list || (editing ? '<div class="el-placeholder">CHILDREN LIST</div>' : "")}</div>`;
    }
  }
  return "";
}

/** Render a template to card HTML. ctx = { vars, photoUrl, logoUrl, children } */
export function renderTemplate(tpl, orientation, kind, ctx, editing = false) {
  const o = orientation === "landscape" ? "landscape" : "portrait";
  const bg = [`background-color:${tpl.bgColor || "#ffffff"}`];
  if (tpl.bgImage) bg.push(`background-image:url('${tpl.bgImage}')`, "background-size:100% 100%");
  const els = (tpl.elements || []).map((e) => renderElement(e, ctx, editing)).join("");
  if (ctx.color) bg.push(`--c:${ctx.color}`);
  return `<div class="card card-${o} card-custom card-${kind}" style="${bg.join(";")}">${els}</div>`;
}

/** Shrink text in "shrink to fit" elements until it fits its box. Call after inserting into the page. */
export function fitText(root) {
  root.querySelectorAll(".el-fit").forEach((el) => {
    const span = el.firstElementChild;
    if (!span) return;
    let size = +el.dataset.fs || 7;
    el.style.fontSize = size + "pt";
    for (let i = 0; i < 40 && (span.scrollWidth > el.clientWidth + 1 || span.offsetHeight > el.clientHeight + 1) && size > 3; i++) {
      size -= 0.25;
      el.style.fontSize = size + "pt";
    }
  });
}

/* ---------------- default layouts ---------------- */

let seq = 0;
export const newId = () => `e${Date.now().toString(36)}${(seq++).toString(36)}`;
const T = (x, y, w, h, text, st = {}) => ({ id: newId(), type: "text", x, y, w, h, text, fontSize: 6.5, color: "#111111", align: "left", valign: "middle", ...st });
const R = (x, y, w, h, fill, st = {}) => ({ id: newId(), type: "rect", x, y, w, h, fill, ...st });
const El = (type, x, y, w, h, st = {}) => ({ id: newId(), type, x, y, w, h, ...st });

/** Front of the card shared by two parents (Settings → 2 parents per card). */
function twoParentFront(orientation, s) {
  const c = s.parentColor || "#b45309";
  const white = { color: "#ffffff" };
  const photoSt = { borderColor: c, borderWidth: 0.4, radius: 1.2, fill: "#eef2f7" };
  const role = { fontSize: 5, bold: true, color: c, align: "center", upper: true, letterSpacing: 0.3, fit: true };
  const name = { fontSize: 6.3, bold: true, upper: true, align: "center", fit: true };
  const local = { fontSize: 6, align: "center", fit: true };
  const rows = ["ID: {parent1Id}", "{parent1Relation}: {parent1Phone}", "{parent2Relation}: {parent2Phone}", "Plate: {vehicles}", "Valid: {validUntil}"];
  const person = (n, x, y, w, ph) => [
    El("photo", x + (w - ph.w) / 2, y, ph.w, ph.h, { ...photoSt, source: `parent${n}` }),
    T(x, y + ph.h + 0.6, w, 2.8, `{parent${n}Relation}`, role),
    T(x, y + ph.h + 3.4, w, 3.6, `{parent${n}Name}`, name),
    T(x, y + ph.h + 7, w, 3.2, `{parent${n}NameLocal}`, local),
  ];
  if (orientation === "landscape") {
    const W = CARD_W;
    return [
      R(0, 0, W, 12, c),
      El("logo", 2.5, 1.5, 9, 9, { radius: 4.5, fill: "#ffffff" }),
      T(13, 1.2, 70, 5.8, "{schoolName}", { ...white, fontSize: 8, bold: true, upper: true, fit: true }),
      T(13, 7, 70, 4, "{schoolNameLocal}", { ...white, fontSize: 6.5 }),
      T(0, 12.4, W, 3.6, "PARENT CARD", { fontSize: 6, bold: true, color: c, align: "center", letterSpacing: 0.6 }),
      ...person(1, 2, 16.5, 17, { w: 15, h: 18.75 }),
      ...person(2, 19.5, 16.5, 17, { w: 15, h: 18.75 }),
      ...rows.map((r, i) => T(38, 16.5 + i * 3.4, 31, 3.4, r, { fontSize: 5.8, fit: true })),
      El("qr", 70, 33.5, 13, 13, { value: "{id}" }),
      R(0, 50, W, 4, c),
      T(0, 50, W, 4, "{academicYear}", { ...white, fontSize: 6, bold: true, align: "center" }),
    ];
  }
  const W = CARD_H, H = CARD_W;
  return [
    R(0, 0, W, 14, c),
    El("logo", 2.5, 2.5, 9, 9, { radius: 4.5, fill: "#ffffff" }),
    T(13, 2, 39, 6.5, "{schoolName}", { ...white, fontSize: 7.5, bold: true, upper: true, fit: true, lineHeight: 1.1 }),
    T(13, 8.5, 39, 4, "{schoolNameLocal}", { ...white, fontSize: 6.5 }),
    T(0, 14.6, W, 3.6, "PARENT CARD", { fontSize: 6, bold: true, color: c, align: "center", letterSpacing: 0.6 }),
    ...person(1, 3, 19, 23.5, { w: 20, h: 25 }),
    ...person(2, 27.5, 19, 23.5, { w: 20, h: 25 }),
    ...rows.map((r, i) => T(3, 57 + i * 3.4, 35, 3.4, r, { fontSize: 6.3, fit: true })),
    El("qr", 39, 62, 12.5, 12.5, { value: "{id}" }),
    R(0, H - 4, W, 4, c),
    T(0, H - 4, W, 4, "{academicYear}", { ...white, fontSize: 6, bold: true, align: "center" }),
  ];
}

/** A starting layout that looks like the built-in design. */
export function defaultTemplate(type, side, orientation, s) {
  if (type === "parent2") return { enabled: false, bgColor: "#ffffff", bgImage: "", elements: twoParentFront(orientation, s) };
  const c = type === "student" ? s.studentColor || "#1d4ed8" : s.parentColor || "#b45309";
  const white = { color: "#ffffff" };
  const label = { parent: "PARENT / GUARDIAN", family: "FAMILY PICKUP CARD" }[type] || "STUDENT ID CARD";
  const rows = type === "parent"
    ? ["ID: {parentId}", "Relation: {relationship}", "Phone: {phone}", "Plate: {transportPlate}", "Valid: {validUntil}"]
    : ["ID: {studentId}", "{study1}", "{study2}", "Valid: {validUntil}"];
  const listEl = type === "family" ? "parents" : "children";
  const listTitle = type === "family" ? "AUTHORIZED TO PICK UP {fullName}" : "AUTHORIZED TO PICK UP";
  const photoSt = { borderColor: c, borderWidth: 0.4, radius: 1.2, fill: "#eef2f7" };
  let els;

  if (orientation === "landscape") {
    const W = CARD_W, H = CARD_H;
    if (side === "front") {
      els = [
        R(0, 0, W, 12, c),
        El("logo", 2.5, 1.5, 9, 9, { radius: 4.5, fill: "#ffffff" }),
        T(13, 1.2, 70, 5.8, "{schoolName}", { ...white, fontSize: 8, bold: true, upper: true, fit: true }),
        T(13, 7, 70, 4, "{schoolNameLocal}", { ...white, fontSize: 6.5 }),
        T(0, 12.4, W, 3.6, label, { fontSize: 6, bold: true, color: c, align: "center", letterSpacing: 0.6 }),
        El("photo", 3, 16.5, 21, 26, photoSt),
        T(27, 16.5, 42, 5, "{fullName}", { fontSize: 9, bold: true, upper: true, fit: true }),
        T(27, 21.5, 42, 4, "{fullNameLocal}", { fontSize: 8 }),
        ...rows.map((r, i) => T(27, 26 + i * 3.5, 42, 3.5, r, r.startsWith("Plate") ? { fit: true } : undefined)),
        El("qr", 70, 33.5, 13, 13, { value: "{id}" }),
        R(0, 50, W, 4, c),
        T(0, 50, W, 4, "{academicYear}", { ...white, fontSize: 6, bold: true, align: "center" }),
      ];
    } else if (type === "student") {
      els = [
        R(0, 0, W, 7, c),
        T(0, 0, W, 7, "{schoolName}", { ...white, fontSize: 7, bold: true, upper: true, align: "center", fit: true }),
        T(3, 9, 58, 3.5, "Name: {fullName}", { bold: true }),
        T(3, 12.5, 58, 3.5, "DOB: {dob}"),
        T(3, 16, 58, 3.5, "Blood: {bloodType}"),
        T(3, 19.5, 58, 3.5, "Emergency: {emergencyPhone}"),
        T(3, 24, 58, 14, "{backText}", { fontSize: 5.8, valign: "top" }),
        El("qr", 66, 9.5, 16, 16, { value: "{id}" }),
        T(62, 26, 24, 3, "{studentId}", { fontSize: 5.5, bold: true, align: "center" }),
        R(55, 42, 27, 0.25, "#333333"),
        T(55, 42.4, 27, 3, "{signatory}", { fontSize: 5.5, align: "center" }),
        R(0, 49, W, 5, c),
        T(0, 49, W, 5, "{contact}", { ...white, fontSize: 5.2, align: "center", fit: true }),
      ];
    } else {
      els = [
        R(0, 0, W, 7, c),
        T(1, 0, W - 2, 7, listTitle, { ...white, fontSize: 7, bold: true, align: "center", fit: true }),
        El(listEl, 3, 9, 79.6, 24, { columns: 2, max: 4, fontSize: 6 }),
        T(3, 33.5, 79.6, 7, "{backText}", { fontSize: 5.8, valign: "top" }),
        R(55, 44, 27, 0.25, "#333333"),
        T(55, 44.4, 27, 3, "{signatory}", { fontSize: 5.5, align: "center" }),
        R(0, 49, W, 5, c),
        T(0, 49, W, 5, "{contact}", { ...white, fontSize: 5.2, align: "center", fit: true }),
      ];
    }
  } else {
    const W = CARD_H, H = CARD_W;
    if (side === "front") {
      els = [
        R(0, 0, W, 14, c),
        El("logo", 2.5, 2.5, 9, 9, { radius: 4.5, fill: "#ffffff" }),
        T(13, 2, 39, 6.5, "{schoolName}", { ...white, fontSize: 7.5, bold: true, upper: true, fit: true, lineHeight: 1.1 }),
        T(13, 8.5, 39, 4, "{schoolNameLocal}", { ...white, fontSize: 6.5 }),
        T(0, 14.6, W, 3.6, label, { fontSize: 6, bold: true, color: c, align: "center", letterSpacing: 0.6 }),
        El("photo", 14.5, 19, 25, 31, photoSt),
        T(3, 51.5, 48, 5, "{fullName}", { fontSize: 9, bold: true, upper: true, align: "center", fit: true }),
        T(3, 56.5, 48, 4, "{fullNameLocal}", { fontSize: 8, align: "center" }),
        ...rows.map((r, i) => T(3, 61 + i * 3.5, 35, 3.5, r, r.startsWith("Plate") ? { fit: true } : undefined)),
        El("qr", 39, 61.5, 12.5, 12.5, { value: "{id}" }),
        R(0, H - 4, W, 4, c),
        T(0, H - 4, W, 4, "{academicYear}", { ...white, fontSize: 6, bold: true, align: "center" }),
      ];
    } else if (type === "student") {
      els = [
        R(0, 0, W, 8, c),
        T(1, 0, W - 2, 8, "{schoolName}", { ...white, fontSize: 7, bold: true, upper: true, align: "center", fit: true }),
        T(3, 10, 48, 3.5, "Name: {fullName}", { bold: true, fit: true }),
        T(3, 13.5, 48, 3.5, "DOB: {dob}"),
        T(3, 17, 48, 3.5, "Blood: {bloodType}"),
        T(3, 20.5, 48, 3.5, "Emergency: {emergencyPhone}"),
        T(3, 25, 48, 14, "{backText}", { fontSize: 5.8, valign: "top" }),
        El("qr", 18.5, 41, 17, 17, { value: "{id}" }),
        T(3, 58.5, 48, 3, "{studentId}", { fontSize: 5.5, bold: true, align: "center" }),
        R(26, 72, 25, 0.25, "#333333"),
        T(26, 72.4, 25, 3, "{signatory}", { fontSize: 5.5, align: "center" }),
        R(0, H - 6, W, 6, c),
        T(1, H - 6, W - 2, 6, "{contact}", { ...white, fontSize: 5.2, align: "center", fit: true }),
      ];
    } else {
      els = [
        R(0, 0, W, 8, c),
        T(1, 0, W - 2, 8, listTitle, { ...white, fontSize: 7, bold: true, align: "center", fit: true }),
        El(listEl, 3, 10, 48, 46, { columns: 1, max: 4, fontSize: 6 }),
        T(3, 57, 48, 12, "{backText}", { fontSize: 5.8, valign: "top" }),
        R(26, 72, 25, 0.25, "#333333"),
        T(26, 72.4, 25, 3, "{signatory}", { fontSize: 5.5, align: "center" }),
        R(0, H - 6, W, 6, c),
        T(1, H - 6, W - 2, 6, "{contact}", { ...white, fontSize: 5.2, align: "center", fit: true }),
      ];
    }
  }
  return { enabled: false, bgColor: "#ffffff", bgImage: "", elements: els };
}
