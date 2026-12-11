import { cardPlates } from "./vehicles.js";
import { shapeOf, adjStyle } from "./photoshape.js";
import { studies, studySummary, studentColor } from "./departments.js";
import { cardFontVars } from "./fonts.js";

// Card rendering. Every card is drawn at true CR80 size (85.6 × 54 mm) so it
// prints 1:1 on a HiTi card printer.

export const CARD_W = 85.6; // mm (long side)
export const CARD_H = 54;   // mm (short side)

export const esc = (v) =>
  String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

export function fmtDate(v) {
  if (!v) return "";
  const d = new Date(v + (String(v).length === 10 ? "T00:00:00" : ""));
  if (isNaN(d)) return esc(v);
  return d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
}

export function qrSvg(text) {
  if (!window.qrcode || !text) return "";
  const qr = window.qrcode(0, "M");
  qr.addData(String(text));
  qr.make();
  return qr.createSvgTag({ cellSize: 2, margin: 0, scalable: true });
}

function photo(url, cls = "card-photo", shape = "portrait", adj = null) {
  return url
    ? `<div class="${cls} shape-${shapeOf(shape)}"><img src="${esc(url)}" alt="" style="${adjStyle(adj)}" /></div>`
    : `<div class="${cls} shape-${shapeOf(shape)} card-photo-empty">PHOTO</div>`;
}

function header(s, label) {
  return `
    <div class="card-head">
      ${s.logoUrl ? `<img class="card-logo" src="${esc(s.logoUrl)}" alt="" />` : ""}
      <div class="card-school">
        <div class="card-school-name">${esc(s.schoolName || "School Name")}</div>
        ${s.schoolNameLocal ? `<div class="card-school-local">${esc(s.schoolNameLocal)}</div>` : ""}
      </div>
    </div>
    <div class="card-label">${esc(label)}</div>`;
}

function shell(s, kind, side, inner, colorOverride) {
  const o = s.orientation === "landscape" ? "landscape" : "portrait";
  const color = colorOverride || (kind === "parent" ? s.parentColor || "#b45309" : s.studentColor || "#1d4ed8");
  return `<div class="card card-${o} card-${kind} card-${side}" style="--c:${esc(color)};${esc(cardFontVars(s))}">${inner}</div>`;
}

// Several values, one per line (e.g. plate numbers).
function rowLines(label, lines) {
  return lines.length ? `<div class="card-row card-lines"><span>${esc(label)}</span><b>${lines.map(esc).join("<br>")}</b></div>` : "";
}

function row(label, value) {
  return value ? `<div class="card-row"><span>${esc(label)}</span><b>${esc(value)}</b></div>` : "";
}

/* ---------------- Student ---------------- */

export function studentFront(st, s) {
  return shell(s, "student", "front", `
    ${header(s, "STUDENT ID CARD")}
    <div class="card-body">
      ${photo(st.photoUrl, "card-photo", s.studentPhotoShape, st.photoAdj)}
      <div class="card-info">
        <div class="card-name">${esc(st.fullName)}</div>
        ${st.fullNameLocal ? `<div class="card-name-local">${esc(st.fullNameLocal)}</div>` : ""}
        ${row("ID", st.studentId)}
        ${studies(st, s).map((x) => row(x.label, x.gradeClass)).join("")}
        ${row("Valid", fmtDate(st.validUntil || s.defaultValidUntil))}
      </div>
      <div class="card-qr">${qrSvg(st.studentId)}</div>
    </div>
    <div class="card-foot">${esc(s.academicYear || "")}</div>`, studentColor(st, s));
}

export function studentBack(st, s) {
  return shell(s, "student", "back", `
    <div class="back-title">${esc(s.schoolName || "")}</div>
    <div class="back-body">
      <div class="back-text">
        ${row("Name", st.fullName)}
        ${row("DOB", fmtDate(st.dob))}
        ${row("Blood", st.bloodType)}
        ${row("Emergency", st.emergencyPhone)}
        <p class="back-note">${esc(s.studentBackText || "This card is the property of the school. If found, please return it to the school office.")}</p>
      </div>
      <div class="back-qr">${qrSvg(st.studentId)}<div>${esc(st.studentId)}</div></div>
    </div>
    <div class="back-sign">
      <div class="sign-line">${esc(s.signatory || "Principal")}</div>
    </div>
    <div class="back-foot">${esc([s.address, s.phone, s.website].filter(Boolean).join(" • "))}</div>`, studentColor(st, s));
}

/* ---------------- Parent ---------------- */

export function parentFront(p, s) {
  return shell(s, "parent", "front", `
    ${header(s, "PARENT / GUARDIAN")}
    <div class="card-body">
      ${photo(p.photoUrl, "card-photo", s.parentPhotoShape, p.photoAdj)}
      <div class="card-info">
        <div class="card-name">${esc(p.fullName)}</div>
        ${p.fullNameLocal ? `<div class="card-name-local">${esc(p.fullNameLocal)}</div>` : ""}
        ${row("ID", p.parentId)}
        ${row("Relation", p.relationship)}
        ${row("Phone", p.phone)}
        ${rowLines("Plate", cardPlates(p))}
        ${row("Valid", fmtDate(p.validUntil || s.defaultValidUntil))}
      </div>
      <div class="card-qr">${qrSvg(p.parentId)}</div>
    </div>
    <div class="card-foot">${esc(s.academicYear || "")}</div>`);
}

export function parentBack(p, s, children = []) {
  const list = children.slice(0, 4).map((c) => `
    <div class="child">
      ${photo(c.photoUrl, "child-photo", s.studentPhotoShape, c.photoAdj)}
      <div><b>${esc(c.fullName)}</b><br><span>${esc([c.studentId, studySummary(c, s)].filter(Boolean).join(" • "))}</span></div>
    </div>`).join("");
  return shell(s, "parent", "back", `
    <div class="back-title">Authorized to pick up</div>
    <div class="children">${list || '<p class="back-note">No students linked.</p>'}</div>
    <p class="back-note">${esc(s.parentBackText || "Please present this card when picking up your child. Report lost cards to the school office immediately.")}</p>
    <div class="back-sign"><div class="sign-line">${esc(s.signatory || "Principal")}</div></div>
    <div class="back-foot">${esc([s.address, s.phone].filter(Boolean).join(" • "))}</div>`);
}

/* ---------------- Parent card with father and mother ---------------- */

export function parentPairFront(pair, s) {
  const { first: f, second: m } = pair;
  const label = (p) => String(p.relationship || "Parent").toUpperCase();
  const person = (p, label) => `
    <div class="pp">
      ${photo(p.photoUrl, "card-photo", s.parentPhotoShape, p.photoAdj)}
      <div class="pp-role">${label}</div>
      <div class="pp-name">${esc(p.fullName)}</div>
      ${p.fullNameLocal ? `<div class="pp-local">${esc(p.fullNameLocal)}</div>` : ""}
    </div>`;
  const plates = cardPlates(f, m);
  return shell(s, "parent", "front", `
    ${header(s, "PARENT CARD")}
    <div class="card-body pair-body">
      <div class="pair-photos">${person(f, esc(label(f)))}${person(m, esc(label(m)))}</div>
      <div class="card-info">
        ${row("ID", [f.parentId, m.parentId].filter(Boolean).join(" / "))}
        ${row(f.relationship || "Parent 1", f.phone)}
        ${row(m.relationship || "Parent 2", m.phone)}
        ${rowLines("Plate", plates)}
        ${row("Valid", fmtDate(f.validUntil || m.validUntil || s.defaultValidUntil))}
      </div>
      <div class="card-qr">${qrSvg(f.parentId)}</div>
    </div>
    <div class="card-foot">${esc(s.academicYear || "")}</div>`);
}

/* ---------------- Family (pickup) card: one student + all their parents ---------------- */

/** All plates on one line: "ភ្នំពេញ 2CE-8833 • ប.មានជ័យ 2A-9366" */
export const transportText = (p) => cardPlates(p).join(" • ");

export function familyFront(st, s) {
  return shell(s, "family", "front", `
    ${header(s, "FAMILY PICKUP CARD")}
    <div class="card-body">
      ${photo(st.photoUrl, "card-photo", s.studentPhotoShape, st.photoAdj)}
      <div class="card-info">
        <div class="card-name">${esc(st.fullName)}</div>
        ${st.fullNameLocal ? `<div class="card-name-local">${esc(st.fullNameLocal)}</div>` : ""}
        ${row("ID", st.studentId)}
        ${studies(st, s).map((x) => row(x.label, x.gradeClass)).join("")}
        ${row("Valid", fmtDate(st.validUntil || s.defaultValidUntil))}
      </div>
      <div class="card-qr">${qrSvg(st.studentId)}</div>
    </div>
    <div class="card-foot">${esc(s.academicYear || "")}</div>`, s.parentColor);
}

export function guardianList(parents, s, max = 4) {
  return parents.slice(0, max).map((p) => `
    <div class="child guardian">
      ${photo(p.photoUrl, "child-photo", s.parentPhotoShape, p.photoAdj)}
      <div><b>${esc(p.fullName)}</b>${p.relationship ? ` <span>(${esc(p.relationship)})</span>` : ""}
        ${p.phone ? `<br><span>☎ ${esc(p.phone)}</span>` : ""}
        ${cardPlates(p).map((x) => `<br><span>🚗 ${esc(x)}</span>`).join("")}</div>
    </div>`).join("");
}

export function familyBack(st, s, parents = []) {
  const list = guardianList(parents, s);
  return shell(s, "family", "back", `
    <div class="back-title">Authorized to pick up ${esc(st.fullName || "")}</div>
    <div class="children guardians">${list || '<p class="back-note">No parents linked to this student.</p>'}</div>
    <p class="back-note">${esc(s.parentBackText || "Please present this card when picking up your child. Report lost cards to the school office immediately.")}</p>
    <div class="back-sign"><div class="sign-line">${esc(s.signatory || "Principal")}</div></div>
    <div class="back-foot">${esc([s.address, s.phone].filter(Boolean).join(" • "))}</div>`, s.parentColor);
}

/* ---------------- Page geometry ---------------- */

export function pageSize(s) {
  return s.orientation === "landscape"
    ? { w: CARD_W, h: CARD_H }
    : { w: CARD_H, h: CARD_W };
}
