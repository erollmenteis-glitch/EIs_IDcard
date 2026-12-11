import {
  configured, auth, db,
  onAuthStateChanged, signInWithEmailAndPassword, signOut, sendPasswordResetEmail,
  collection, doc, getDoc, getDocs, setDoc, addDoc, updateDoc, deleteDoc,
  query, orderBy, limit, serverTimestamp, writeBatch,
} from "./firebase.js";
import { esc, fmtDate, studentFront, studentBack, parentFront, parentBack, parentPairFront, familyFront, familyBack, transportText, pageSize } from "./cards.js";
import { pairOf, cardOwner, pairContext } from "./family.js";
import { initUsers } from "./users.js";
import { SPEC, readTable, prepareImport, exportRecords, downloadTemplate } from "./importexport.js";
import { tplKey, renderTemplate, fitText, buildVars } from "./templates.js";
import { initDesigner, fileToDataUrl } from "./designer.js";
import { studies, studentColor, findDept } from "./departments.js";
import { PROVINCES, TYPES, parsePlates, cleanVehicles, vehiclesOf, plateLines, legacyFields } from "./vehicles.js";
import { yearsOf, nextYear, withCurrentYear, yearForDate, printedThisYear } from "./years.js";
import { applyCachedTheme, themeFromSettings, paletteFromImage } from "./theme.js";
applyCachedTheme();
import { SHAPES, shapeOf, adjStyle, cleanAdj, elementRadius } from "./photoshape.js";
import { openCrop } from "./crop.js";
import { initI18n, tr } from "./i18n.js";
import { registerFonts, uploadedFonts, khmerFontList, fontStack, readFontFile } from "./fonts.js";

initI18n();

// Background removal loads a 16 MB model, so only fetch it when first used.
let bgModule = null;
// Load the bundled Khmer card font early so previews and prints never fall back to a system font.
const khmerFont = Promise.all(["400", "700"].map((w) => document.fonts.load(`${w} 10pt "Card Khmer"`, "ក"))).catch(() => {});
const bgRemover = () => (bgModule ||= import("./bgremove.js"));

/* ============================ state ============================ */
const DEFAULT_SETTINGS = {
  schoolName: "Your School Name",
  schoolNameLocal: "",
  address: "",
  phone: "",
  website: "",
  logoUrl: "",
  orientation: "portrait",
  themeMode: "logo",
  themePrimary: "#1d4ed8",
  themeAccent: "#f59e0b",
  studentColor: "#1d4ed8",
  parentColor: "#b45309",
  academicYear: "2026-2027",
  defaultValidUntil: "2027-07-31",
  signatory: "Principal",
  autoRemoveBg: "no",
  studentPhotoShape: "portrait",
  parentPhotoShape: "portrait",
  parentCardMode: "pair",
  departments: [],
  studentBackText: "",
  parentBackText: "",
  offsetX: 0,
  offsetY: 0,
  bleed: 100,
};

const state = {
  user: null,
  settings: { ...DEFAULT_SETTINGS },
  students: [],
  parents: [],
  templates: {},
  photoOriginal: null,
  queue: JSON.parse(localStorage.getItem("printQueue") || "[]"), // [{type:'student'|'parent', id}]
  editing: null,
  pendingPhoto: null,
  adj: { z: 1, x: 50, y: 50 }, // photo zoom/position being edited in the open dialog
  parentChildren: [],
};

const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => [...document.querySelectorAll(sel)];

function toast(msg, isErr = false) {
  const t = $("#toast");
  t.textContent = msg;
  t.className = "toast" + (isErr ? " err" : "");
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => t.classList.add("hidden"), 3500);
}

const safeId = (v) => String(v).trim().replace(/[\/#?\[\]]/g, "-");

/* ============================ auth ============================ */
if (!configured) $("#config-warning").classList.remove("hidden");

$("#login-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const f = new FormData(e.target);
  $("#login-error").textContent = "";
  try {
    await signInWithEmailAndPassword(auth, f.get("email"), f.get("password"));
  } catch (err) {
    $("#login-error").textContent = err.code === "auth/invalid-credential" ? "Wrong email or password." : err.message;
  }
});

$("#btn-reset").addEventListener("click", async () => {
  const email = $("#login-form").email.value;
  if (!email) return ($("#login-error").textContent = "Type your email first.");
  try {
    await sendPasswordResetEmail(auth, email);
    toast("Password reset email sent.");
  } catch (err) {
    $("#login-error").textContent = err.message;
  }
});

$("#btn-logout").addEventListener("click", () => signOut(auth));

onAuthStateChanged(auth, async (user) => {
  state.user = user;
  if (!user) {
    $("#view-app").classList.add("hidden");
    $("#view-login").classList.remove("hidden");
    return;
  }
  try {
    const staff = await getDoc(doc(db, "staff", user.uid));
    if (!staff.exists()) throw new Error("not-staff");
    state.role = staff.data().role || "staff";
    if (state.role === "disabled") throw new Error("disabled");
    // Keep the Users list up to date (staff may only change these two fields of their own record).
    updateDoc(doc(db, "staff", user.uid), { email: user.email, lastLoginAt: serverTimestamp() }).catch(() => {});
  } catch (err) {
    $("#login-error").textContent = err.message === "disabled"
      ? "Your access to this system has been removed. Ask an admin if you need it back."
      : `This account is not registered as staff. Ask an admin to add it in the Users tab (UID ${user.uid}).`;
    await signOut(auth);
    return;
  }
  document.querySelectorAll(".admin-only").forEach((el) => el.classList.toggle("hidden", state.role !== "admin"));
  $("#view-login").classList.add("hidden");
  $("#view-app").classList.remove("hidden");
  $("#user-email").textContent = `${user.email} (${state.role})`;
  await loadAll();
});

async function loadAll() {
  try {
    const [s, st, pa, tp, fn] = await Promise.all([
      getDoc(doc(db, "settings", "school")),
      getDocs(collection(db, "students")),
      getDocs(collection(db, "parents")),
      getDocs(collection(db, "templates")).catch(() => ({ docs: [] })),
      getDocs(collection(db, "fonts")).catch(() => ({ docs: [] })),
    ]);
    state.fontDocs = fn.docs.map((d) => ({ id: d.id, ...d.data() }));
    await registerFonts(state.fontDocs);
    state.templates = Object.fromEntries(tp.docs.map((d) => [d.id, d.data()]));
    state.settings = withCurrentYear({ ...DEFAULT_SETTINGS, ...(s.exists() ? s.data() : {}) });
    state.students = st.docs.map((d) => ({ _id: d.id, ...d.data() })).sort(byName);
    state.parents = pa.docs.map((d) => ({ _id: d.id, ...d.data() })).sort(byName);
  } catch (err) {
    toast("Could not load data: " + err.message, true);
  }
  applyBranding(state.settings);
  renderStudents();
  renderParents();
  renderQueue();
  fillSettingsForm();
}
const byName = (a, b) => String(a.fullName || "").localeCompare(String(b.fullName || ""));

/* ---------- table labels for the phone layout ----------
   On small screens each table row is shown as a card; every cell gets its column name as a label. */
function labelTable(table) {
  const heads = [...table.querySelectorAll("thead th")].map((th) => th.textContent.trim());
  for (const tr of table.querySelectorAll("tbody tr")) {
    [...tr.children].forEach((td, i) => { if (heads[i] && !td.hasAttribute("colspan")) td.dataset.label = heads[i]; });
  }
}
new MutationObserver((muts) => {
  const tables = new Set(muts.map((m) => m.target.closest?.("table.grid")).filter(Boolean));
  tables.forEach(labelTable);
}).observe(document.body, { childList: true, subtree: true });

/* ============================ tabs ============================ */
$("#nav").addEventListener("click", (e) => {
  const b = e.target.closest("button[data-tab]");
  if (!b) return;
  $$("#nav button").forEach((x) => x.classList.toggle("active", x === b));
  $$(".tab").forEach((t) => t.classList.toggle("hidden", t.id !== "tab-" + b.dataset.tab));
  if (b.dataset.tab === "history") loadHistory();
  if (b.dataset.tab === "print") { renderQueue(); fillPrinterOptions(); }
  if (b.dataset.tab === "settings") renderSettingsPreview();
  if (b.dataset.tab === "designer") designer.open();
  if (b.dataset.tab === "users") users.open();
});

/* ============================ students ============================ */
function filteredStudents() {
  const q = $("#student-search").value.trim().toLowerCase();
  const g = $("#student-grade-filter").value;
  const dep = $("#student-dept-filter").value;
  const pf = $("#student-print-filter").value;
  const inDept = (s) => [s.department, s.department2].some((x) =>
    (findDept(x, state.settings)?.name || String(x ?? "").trim()) === dep);
  return state.students.filter((s) =>
    (!g || s.grade === g || s.grade2 === g) &&
    (!pf || printedThisYear(s, state.settings) === (pf === "yes")) &&
    (!dep || (dep === "__none" ? !s.department && !s.department2 : inDept(s))) &&
    (!q || [s.studentId, s.fullName, s.fullNameLocal, s.department, s.grade, s.className, s.department2, s.grade2, s.className2]
      .join(" ").toLowerCase().includes(q)));
}

function deptNames() {
  const names = (state.settings.departments || []).map((d) => d.name).filter(Boolean);
  for (const s of state.students) {
    for (const x of [s.department, s.department2]) {
      const n = findDept(x, state.settings)?.name || String(x ?? "").trim();
      if (n && !names.includes(n)) names.push(n);
    }
  }
  return names;
}

// Printed column: this year's status, with the all-time count as a hint.
function printTag(r) {
  const yr = state.settings.academicYear;
  if (printedThisYear(r, state.settings)) return `<span class="tag" title="Printed ${r.printCount || 1}× in total">✓ ${esc(yr)}</span>`;
  if (r.printCount) return `<span class="tag old" title="Printed ${r.printCount}× in total, last in ${esc(r.lastPrintedYear || "an earlier year")}">not this year</span>`;
  return `<span class="tag no">no</span>`;
}

function renderStudents() {
  const q = $("#student-search").value.trim().toLowerCase();
  const g = $("#student-grade-filter").value;
  const grades = [...new Set(state.students.flatMap((s) => [s.grade, s.grade2]).filter(Boolean))].sort();
  const sel = $("#student-grade-filter");
  sel.innerHTML = `<option value="">All grades</option>` + grades.map((x) => `<option ${x === g ? "selected" : ""}>${esc(x)}</option>`).join("");
  const dep = $("#student-dept-filter").value;
  $("#student-dept-filter").innerHTML = `<option value="">All departments</option>` +
    deptNames().map((x) => `<option ${x === dep ? "selected" : ""}>${esc(x)}</option>`).join("") +
    `<option value="__none" ${dep === "__none" ? "selected" : ""}>No department</option>`;

  const rows = filteredStudents();

  $("#student-rows").innerHTML = rows.map((s) => `
    <tr data-id="${esc(s._id)}">
      <td><input type="checkbox" class="row-check" /></td>
      <td>${s.thumb ? `<img class="thumb" src="${esc(s.thumb)}" alt="" />` : `<div class="thumb"></div>`}</td>
      <td>${esc(s.studentId)}</td>
      <td><b>${esc(s.fullName)}</b>${s.fullNameLocal ? `<br><span class="muted">${esc(s.fullNameLocal)}</span>` : ""}</td>
      <td>${studies(s, state.settings).map((x) => `<div class="study-line"><span class="dept-dot" style="background:${esc(x.color || "transparent")}"></span>${
        x.department ? `<b title="${esc(x.department)}">${esc(x.short)}</b> ` : ""}${esc(x.gradeClass)}</div>`).join("")}</td>
      <td>${fmtDate(s.validUntil || state.settings.defaultValidUntil)}</td>
      <td>${printTag(s)}</td>
      <td class="actions">
        <button class="btn small" data-act="preview">Preview</button>
        <button class="btn small" data-act="queue">+ Queue</button>
        <button class="btn small" data-act="family" title="Family pickup card (student + all linked parents)">Family</button>
        <button class="btn small" data-act="edit">Edit</button>
        <button class="btn small danger" data-act="delete">Delete</button>
      </td>
    </tr>`).join("");
  $("#student-empty").classList.toggle("hidden", state.students.length > 0);
  $("#student-check-all").checked = false;
}
$("#student-search").addEventListener("input", renderStudents);
$("#student-grade-filter").addEventListener("change", renderStudents);
$("#student-dept-filter").addEventListener("change", renderStudents);
$("#student-print-filter").addEventListener("change", renderStudents);
$("#parent-print-filter").addEventListener("change", () => renderParents());
$("#student-check-all").addEventListener("change", (e) => $$("#student-rows .row-check").forEach((c) => (c.checked = e.target.checked)));

$("#student-rows").addEventListener("click", async (e) => {
  const btn = e.target.closest("button[data-act]");
  if (!btn) return;
  const id = btn.closest("tr").dataset.id;
  const st = state.students.find((s) => s._id === id);
  switch (btn.dataset.act) {
    case "edit": return openStudent(st);
    case "queue": addToQueue("student", [id]); return;
    case "preview": return showPreview("student", st);
    case "family": return showPreview("family", st);
    case "delete":
      if (!confirm(`Delete student ${st.fullName}?`)) return;
      await deleteDoc(doc(db, "students", id));
      deleteDoc(doc(db, "photos", photoKey("student", id))).catch(() => {});
      state.students = state.students.filter((s) => s._id !== id);
      removeFromQueue("student", id);
      renderStudents();
      toast("Student deleted.");
  }
});

$("#btn-student-add").addEventListener("click", () => openStudent(null));
$("#btn-family-queue").addEventListener("click", () => {
  const ids = $$("#student-rows tr").filter((tr) => tr.querySelector(".row-check").checked).map((tr) => tr.dataset.id);
  if (!ids.length) return toast("Select students first.", true);
  const none = ids.filter((id) => !parentsOf(studentById(id)).length).length;
  addToQueue("family", ids);
  if (none) toast(`${none} of the selected students have no linked parents yet: their family card back will be empty.`, true);
});
$("#btn-student-queue").addEventListener("click", () => {
  const ids = $$("#student-rows tr").filter((tr) => tr.querySelector(".row-check").checked).map((tr) => tr.dataset.id);
  if (!ids.length) return toast("Select students first.", true);
  addToQueue("student", ids);
});

function openStudent(st) {
  state.editing = st;
  resetPhoto("student");
  $("#dlg-student").returnValue = "";
  const f = $("#student-form");
  f.reset();
  $("#student-form-title").textContent = st ? "Edit student" : "New student";
  f.querySelectorAll("[data-dept-select]").forEach((sel) => {
    const cur = String(st?.[sel.name] ?? "").trim();
    const canon = findDept(cur, state.settings)?.name || cur;
    const names = (state.settings.departments || []).map((d) => d.name).filter(Boolean);
    if (canon && !names.includes(canon)) names.push(canon);
    sel.innerHTML = `<option value="">${sel.name === "department" ? "(none)" : "(none: one department only)"}</option>` +
      names.map((n) => `<option>${esc(n)}</option>`).join("");
  });
  for (const el of f.elements) {
    if (!el.name) continue;
    const v = st?.[el.name] ?? "";
    el.value = el.dataset.deptSelect !== undefined ? findDept(v, state.settings)?.name || v : v;
  }
  if (!st && (state.settings.departments || []).length === 1) f.department.value = state.settings.departments[0].name;
  if (!st) f.validUntil.value = state.settings.defaultValidUntil || "";
  f.studentId.readOnly = !!st;
  showDialogPhoto("student", st);
  initAdj("student", st);
  $("#student-photo").value = "";
  $("#dlg-student").showModal();
}


$("#dlg-student").addEventListener("close", async () => {
  if ($("#dlg-student").returnValue !== "save") return;
  const f = $("#student-form");
  const data = Object.fromEntries(new FormData(f).entries());
  data.studentId = data.studentId.trim();
  const id = state.editing?._id || safeId(data.studentId);
  if (!state.editing && state.students.some((s) => s._id === id)) {
    toast(`Student ID ${data.studentId} already exists.`, true);
    return;
  }
  try {
    data.photoAdj = cleanAdj(state.adj);
    if (state.pendingPhoto) Object.assign(data, await savePhoto("student", id, state.pendingPhoto));
    data.updatedAt = serverTimestamp();
    if (!state.editing) data.createdAt = serverTimestamp();
    await setDoc(doc(db, "students", id), data, { merge: true });
    const merged = { ...(state.editing || {}), ...data, _id: id, photoUrl: photoCache.get(photoKey("student", id))?.data || "" };
    state.students = [...state.students.filter((s) => s._id !== id), merged].sort(byName);
    renderStudents();
    toast("Student saved.");
  } catch (err) {
    toast("Save failed: " + err.message, true);
  }
});

/* ============================ parents ============================ */
const studentById = (id) => state.students.find((s) => s._id === id);

function filteredParents() {
  const q = $("#parent-search").value.trim().toLowerCase();
  const pf = $("#parent-print-filter").value;
  return state.parents.filter((p) => {
    if (pf && printedThisYear(p, state.settings) !== (pf === "yes")) return false;
    if (!q) return true;
    const kids = (p.studentIds || []).map((id) => studentById(id)?.fullName || "").join(" ");
    return [p.parentId, p.fullName, p.fullNameLocal, p.phone, p.relationship, p.transport, plateLines(p).join(" "), kids].join(" ").toLowerCase()
      .replace(/[\s-]/g, "").includes(q.replace(/[\s-]/g, ""));
  });
}

function partnerNote(p) {
  const pair = pairOf(p, state.parents, state.settings);
  if (!pair) return "";
  const other = pair.first === p ? pair.second : pair.first;
  return `<br><span class="muted small" title="These two parents share one parent card">👪 Card with ${esc(other.fullName)}</span>`;
}

function renderParents() {
  const q = $("#parent-search").value.trim().toLowerCase();
  const rows = filteredParents();
  $("#parent-rows").innerHTML = rows.map((p) => `
    <tr data-id="${esc(p._id)}">
      <td><input type="checkbox" class="row-check" /></td>
      <td>${p.thumb ? `<img class="thumb" src="${esc(p.thumb)}" alt="" />` : `<div class="thumb"></div>`}</td>
      <td>${esc(p.parentId)}</td>
      <td><b>${esc(p.fullName)}</b>${p.fullNameLocal ? `<br><span class="muted">${esc(p.fullNameLocal)}</span>` : ""}${partnerNote(p)}</td>
      <td>${esc(p.relationship)}</td>
      <td>${esc(p.phone)}${plateLines(p).map((x) => `<br><span class="muted small">🚗 ${esc(x)}</span>`).join("")}</td>
      <td>${(p.studentIds || []).map((id) => esc(studentById(id)?.fullName || id)).join("<br>")}</td>
      <td>${printTag(p)}</td>
      <td class="actions">
        <button class="btn small" data-act="preview">Preview</button>
        <button class="btn small" data-act="queue">+ Queue</button>
        <button class="btn small" data-act="edit">Edit</button>
        <button class="btn small danger" data-act="delete">Delete</button>
      </td>
    </tr>`).join("");
  $("#parent-empty").classList.toggle("hidden", state.parents.length > 0);
  $("#parent-check-all").checked = false;
}
$("#parent-search").addEventListener("input", renderParents);
$("#parent-check-all").addEventListener("change", (e) => $$("#parent-rows .row-check").forEach((c) => (c.checked = e.target.checked)));

$("#parent-rows").addEventListener("click", async (e) => {
  const btn = e.target.closest("button[data-act]");
  if (!btn) return;
  const id = btn.closest("tr").dataset.id;
  const p = state.parents.find((x) => x._id === id);
  switch (btn.dataset.act) {
    case "edit": return openParent(p);
    case "queue": addToQueue("parent", [id]); return;
    case "preview": return showPreview("parent", cardOwner(p, state.parents, state.settings));
    case "delete":
      if (!confirm(`Delete parent ${p.fullName}?`)) return;
      await deleteDoc(doc(db, "parents", id));
      deleteDoc(doc(db, "photos", photoKey("parent", id))).catch(() => {});
      state.parents = state.parents.filter((x) => x._id !== id);
      removeFromQueue("parent", id);
      renderParents();
      toast("Parent deleted.");
  }
});

$("#btn-parent-add").addEventListener("click", () => openParent(null));
$("#btn-parent-queue").addEventListener("click", () => {
  const ids = $$("#parent-rows tr").filter((tr) => tr.querySelector(".row-check").checked).map((tr) => tr.dataset.id);
  if (!ids.length) return toast("Select parents first.", true);
  addToQueue("parent", ids);
});

function openParent(p) {
  state.editing = p;
  resetPhoto("parent");
  state.parentChildren = [...(p?.studentIds || [])];
  $("#dlg-parent").returnValue = "";
  const f = $("#parent-form");
  f.reset();
  $("#parent-form-title").textContent = p ? "Edit parent / guardian" : "New parent / guardian";
  fillPartnerOptions(p?.cardPartner || "");
  for (const el of f.elements) if (el.name) el.value = p?.[el.name] ?? (el.tagName === "SELECT" ? el.options[0].value : "");
  if (!p) f.validUntil.value = state.settings.defaultValidUntil || "";
  f.parentId.readOnly = !!p;
  showDialogPhoto("parent", p);
  initAdj("parent", p);
  $("#parent-photo").value = "";
  $("#parent-child-search").value = "";
  $("#parent-child-results").innerHTML = "";
  renderChildChips();
  state.vehicles = vehiclesOf(p).map((v) => ({ ...v }));
  renderVehicleRows();
  $("#dlg-parent").showModal();
}

/* ---------- vehicles editor (parent dialog) ---------- */
$("#transport-options").innerHTML = TYPES.map((t) => `<option>${esc(t)}</option>`).join("");
$("#province-options").innerHTML = PROVINCES.map((t) => `<option>${esc(t)}</option>`).join("");
function renderVehicleRows() {
  $("#vehicle-rows").innerHTML = state.vehicles.map((v, i) => `
    <div class="vehicle-row" data-i="${i}">
      <label><span>Type</span><input data-v="type" list="transport-options" value="${esc(v.type)}" placeholder="Car" /></label>
      <label><span>Province</span><input data-v="province" list="province-options" value="${esc(v.province)}" placeholder="ភ្នំពេញ" /></label>
      <label><span>Plate number</span><input data-v="plate" value="${esc(v.plate)}" placeholder="2CE-8833" /></label>
      <button type="button" class="btn small danger" data-vdel="${i}" title="Remove">✕</button>
    </div>`).join("") || `<p class="muted small">No vehicle.</p>`;
}
$("#vehicle-rows").addEventListener("input", (e) => {
  const r = e.target.closest("[data-i]");
  if (r && e.target.dataset.v) state.vehicles[+r.dataset.i][e.target.dataset.v] = e.target.value;
});
$("#vehicle-rows").addEventListener("click", (e) => {
  if (e.target.dataset.vdel === undefined) return;
  state.vehicles.splice(+e.target.dataset.vdel, 1);
  renderVehicleRows();
});
// Pasting several plates (one per line) fills one row each.
$("#vehicle-rows").addEventListener("paste", (e) => {
  const text = e.clipboardData?.getData("text") || "";
  const r = e.target.closest("[data-i]");
  if (!r || !/[\n;]/.test(text.trim())) return;
  const i = +r.dataset.i;
  const found = parsePlates(text, state.vehicles[i]?.type || "Car");
  if (!found.length) return;
  e.preventDefault();
  const cur = state.vehicles[i];
  const empty = !cur.plate && !cur.province;
  state.vehicles.splice(empty ? i : i + 1, empty ? 1 : 0, ...found);
  renderVehicleRows();
  toast(`Added ${found.length} plate number(s).`);
});
$("#btn-vehicle-add").addEventListener("click", () => {
  state.vehicles.push({ type: state.vehicles.at(-1)?.type || "Car", province: state.vehicles.at(-1)?.province || "", plate: "" });
  renderVehicleRows();
  $("#vehicle-rows .vehicle-row:last-child [data-v=plate]").focus();
});

// "Share card with": parents of the same children (Settings → 2 parents per card).
function fillPartnerOptions(selected = $("#parent-form").cardPartner.value) {
  const sel = $("#parent-form").cardPartner;
  const me = state.editing?._id;
  const kids = new Set(state.parentChildren);
  const others = state.parents.filter((x) => x._id !== me && ((x.studentIds || []).some((id) => kids.has(id)) || x._id === selected));
  sel.innerHTML = `<option value="">Automatic</option><option value="__none">Own card (no partner)</option>` +
    others.map((x) => `<option value="${esc(x._id)}">${esc(x.fullName)}${x.relationship ? ` (${esc(x.relationship)})` : ""}</option>`).join("");
  sel.value = selected;
  if (sel.value !== selected) sel.value = "";
  $("#partner-row").classList.toggle("hidden", state.settings.parentCardMode === "single");
}

// Keep a hand-picked partner in step: both parents point at each other, and a
// previous partner of either is released.
async function syncCardPartner(id, now, before) {
  const real = (v) => v && !v.startsWith("__");
  const byId = (x) => state.parents.find((r) => r._id === x);
  const changes = [];
  if (real(before) && before !== now && byId(before)?.cardPartner === id) changes.push([byId(before), ""]);
  if (real(now)) {
    const partner = byId(now);
    if (partner && partner.cardPartner !== id) {
      if (real(partner.cardPartner) && byId(partner.cardPartner)?.cardPartner === partner._id) changes.push([byId(partner.cardPartner), ""]);
      changes.push([partner, id]);
    }
  }
  for (const [r, v] of changes) {
    await setDoc(doc(db, "parents", r._id), { cardPartner: v }, { merge: true });
    r.cardPartner = v;
  }
}

function renderChildChips() {
  $("#parent-children").innerHTML = state.parentChildren.map((id) => {
    const s = studentById(id);
    return `<span class="chip">${esc(s ? `${s.fullName} (${s.studentId})` : id)}<button type="button" data-rm="${esc(id)}">×</button></span>`;
  }).join("");
  fillPartnerOptions();
}
$("#parent-children").addEventListener("click", (e) => {
  const id = e.target.dataset.rm;
  if (!id) return;
  state.parentChildren = state.parentChildren.filter((x) => x !== id);
  renderChildChips();
});
$("#parent-child-search").addEventListener("input", (e) => {
  const q = e.target.value.trim().toLowerCase();
  const hits = q ? state.students.filter((s) =>
    !state.parentChildren.includes(s._id) &&
    [s.studentId, s.fullName, s.fullNameLocal].join(" ").toLowerCase().includes(q)).slice(0, 8) : [];
  $("#parent-child-results").innerHTML = hits.map((s) =>
    `<div data-id="${esc(s._id)}">${esc(s.fullName)} — ${esc(s.studentId)} ${esc(studies(s, state.settings).map((x) => x.text).join(" • "))}</div>`).join("");
});
$("#parent-child-search").addEventListener("keydown", (e) => { if (e.key === "Enter") e.preventDefault(); });
$("#parent-child-results").addEventListener("click", (e) => {
  const id = e.target.closest("[data-id]")?.dataset.id;
  if (!id) return;
  state.parentChildren.push(id);
  $("#parent-child-search").value = "";
  $("#parent-child-results").innerHTML = "";
  renderChildChips();
});


$("#dlg-parent").addEventListener("close", async () => {
  if ($("#dlg-parent").returnValue !== "save") return;
  const f = $("#parent-form");
  const data = Object.fromEntries(new FormData(f).entries());
  data.parentId = data.parentId.trim();
  data.studentIds = state.parentChildren;
  data.vehicles = cleanVehicles(state.vehicles);
  Object.assign(data, legacyFields(data.vehicles));
  const id = state.editing?._id || safeId(data.parentId);
  if (!state.editing && state.parents.some((p) => p._id === id)) {
    toast(`Parent ID ${data.parentId} already exists.`, true);
    return;
  }
  try {
    data.photoAdj = cleanAdj(state.adj);
    if (state.pendingPhoto) Object.assign(data, await savePhoto("parent", id, state.pendingPhoto));
    data.updatedAt = serverTimestamp();
    if (!state.editing) data.createdAt = serverTimestamp();
    await setDoc(doc(db, "parents", id), data, { merge: true });
    const before = state.editing?.cardPartner || "";
    const merged = { ...(state.editing || {}), ...data, _id: id, photoUrl: photoCache.get(photoKey("parent", id))?.data || "" };
    state.parents = [...state.parents.filter((p) => p._id !== id), merged].sort(byName);
    await syncCardPartner(id, data.cardPartner || "", before);
    renderParents();
    toast("Parent saved.");
  } catch (err) {
    toast("Save failed: " + err.message, true);
  }
});

/* ============================ photos ============================ */
// Crop to 4:5 portrait and scale to 600×750 JPEG, enough for 300 dpi on the card.
function resizeImage(file, w = 600, h = 750) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const target = w / h;
      let sw = img.width, sh = img.height, sx = 0, sy = 0;
      if (sw / sh > target) { sw = sh * target; sx = (img.width - sw) / 2; }
      else { sh = sw / target; sy = (img.height - sh) / 4; } // keep the face: crop more from the bottom
      const c = document.createElement("canvas");
      c.width = w; c.height = h;
      c.getContext("2d").drawImage(img, sx, sy, sw, sh, 0, 0, w, h);
      c.toBlob((b) => (b ? resolve(b) : reject(new Error("resize failed"))), "image/jpeg", 0.9);
    };
    img.onerror = reject;
    img.src = URL.createObjectURL(file);
  });
}

/* ---------- photos stored in Firestore (no Cloud Storage / billing needed) ----------
 * photos/{type}_{id} = { data: <image data URL, ~40-80 KB> }
 * The student/parent record keeps a ~3 KB `thumb` for lists and `photoV` (version).
 * Full photos are loaded only when a card is shown or printed, then cached. */
const photoKey = (type, id) => `${type}_${id}`;
const photoCache = new Map(); // key -> { v, data }

async function ensurePhotos(type, recs) {
  const list = recs.filter(Boolean);
  await Promise.all(list.map(async (r) => {
    const key = photoKey(type, r._id);
    if (!r.photoV || photoCache.get(key)?.v === r.photoV) return;
    try {
      const snap = await getDoc(doc(db, "photos", key));
      photoCache.set(key, { v: r.photoV, data: snap.exists() ? snap.data().data : "" });
    } catch { /* show the card without a photo */ }
  }));
  for (const r of list) {
    const c = r.photoV && photoCache.get(photoKey(type, r._id));
    r.photoUrl = c?.data || "";
  }
}

// Load every photo the given cards need (parents' cards also show their children).
async function ensureCardPhotos(items) {
  const students = items.filter((q) => q.type === "student" || q.type === "family").map((q) => q.rec);
  const parents = items.filter((q) => q.type === "parent").map((q) => q.rec);
  for (const q of items) if (q.type === "family") parents.push(...parentsOf(q.rec));
  for (const q of items) if (q.type === "parent") {
    const pair = pairOf(q.rec, state.parents, state.settings);
    if (pair) parents.push(pair.first, pair.second);
  }
  for (const p of parents) for (const sid of p.studentIds || []) students.push(studentById(sid));
  await Promise.all([ensurePhotos("student", students), ensurePhotos("parent", parents)]);
}

function drawToDataUrl(img, w, h, type, quality) {
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  const ctx = c.getContext("2d");
  if (type === "image/jpeg") { ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, w, h); }
  ctx.drawImage(img, 0, 0, w, h);
  return c.toDataURL(type, quality);
}

async function encodePhoto(blob) {
  const img = await new Promise((res, rej) => {
    const i = new Image();
    i.onload = () => res(i);
    i.onerror = () => rej(new Error("Could not read photo"));
    i.src = URL.createObjectURL(blob);
  });
  const png = blob.type === "image/png"; // transparent background
  const ratio = img.height / img.width; // keep the photo's own shape (e.g. square for a circle crop)
  let w = 480, h = Math.round(480 * ratio), q = 0.85, data;
  // Stay well under Firestore's 1 MB document limit.
  for (let i = 0; i < 6; i++) {
    // WebP keeps transparency at a fraction of PNG's size (browsers without WebP encoding fall back to PNG).
    data = drawToDataUrl(img, w, h, png ? "image/webp" : "image/jpeg", q);
    if (data.length < 700000) break;
    w = Math.round(w * 0.85); h = Math.round(h * 0.85); q -= 0.08;
  }
  const thumb = drawToDataUrl(img, 72, Math.round(72 * ratio), "image/jpeg", 0.7);
  return { data, thumb };
}

async function savePhoto(type, id, blob) {
  const { data, thumb } = await encodePhoto(blob);
  const photoV = Date.now();
  await setDoc(doc(db, "photos", photoKey(type, id)), { data, updatedAt: serverTimestamp() });
  photoCache.set(photoKey(type, id), { v: photoV, data });
  return { thumb, photoV };
}

async function showDialogPhoto(p, rec) {
  const img = $(`#${p}-photo-preview`);
  if (rec?.thumb) img.src = rec.thumb; else img.removeAttribute("src");
  if (!rec?.photoV) return;
  await ensurePhotos(p, [rec]);
  if (state.editing === rec && !state.pendingPhoto && rec.photoUrl) img.src = rec.photoUrl;
}

/* ---------- photo dialog: choose, remove background, undo ---------- */
const photoStatus = (p, msg) => { document.querySelector(`[data-photo-status="${p}"]`).textContent = msg; };
const bgChoice = (p) => {
  const v = document.querySelector(`[data-bgchoice="${p}"]`).value;
  return v === "custom" ? document.querySelector(`[data-bgcustom="${p}"]`).value : v;
};
function setPhoto(p, blob) {
  state.pendingPhoto = blob;
  $(`#${p}-photo-preview`).src = URL.createObjectURL(blob);
}
function resetPhoto(p) {
  state.pendingPhoto = null;
  state.photoOriginal = null;
  state.cropSource = null; // the full photo the crop tool works from
  photoStatus(p, "");
  document.querySelector(`[data-undo-photo="${p}"]`).classList.add("hidden");
}

async function runRemoveBg(p) {
  let source = state.photoOriginal;
  if (!source) {
    if (state.editing?.photoV) await ensurePhotos(p, [state.editing]);
    const url = state.editing?.photoUrl;
    if (!url) return toast("Choose a photo first.", true);
    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error(res.status);
      source = await res.blob();
      state.photoOriginal = source;
    } catch {
      return toast("Can't read the saved photo. Choose the photo file again, then remove the background.", true);
    }
  }
  const btn = document.querySelector(`[data-rmbg="${p}"]`);
  btn.disabled = true;
  photoStatus(p, "Removing background… (the first time downloads the AI model, ~16 MB)");
  try {
    const { removeBackground } = await bgRemover();
    setPhoto(p, await removeBackground(source, { bg: bgChoice(p) }));
    photoStatus(p, "Background removed. Click Save to keep it.");
    document.querySelector(`[data-undo-photo="${p}"]`).classList.remove("hidden");
  } catch (err) {
    photoStatus(p, "");
    toast("Background removal failed: " + err.message, true);
  } finally {
    btn.disabled = false;
  }
}

for (const p of ["student", "parent"]) {
  $(`#${p}-photo`).addEventListener("change", async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const { aspect } = photoFrameFor(p);
    state.cropSource = { blob: file, box: null, shape: null };
    state.photoOriginal = await resizeImage(file, 600, Math.round(600 / aspect));
    setPhoto(p, state.photoOriginal);
    setAdj(p, null); // a new photo starts centred
    photoStatus(p, "");
    document.querySelector(`[data-undo-photo="${p}"]`).classList.add("hidden");
    if (state.settings.autoRemoveBg === "yes") runRemoveBg(p);
    else bgRemover().then((m) => m.preload()).catch(() => {});
  });
  document.querySelector(`[data-rmbg="${p}"]`).addEventListener("click", () => runRemoveBg(p));
  document.querySelector(`[data-crop-photo="${p}"]`).addEventListener("click", () => runCrop(p));
  document.querySelector(`[data-bgchoice="${p}"]`).addEventListener("change", (e) => {
    document.querySelector(`[data-bgcustom="${p}"]`).classList.toggle("hidden", e.target.value !== "custom");
  });
  document.querySelector(`[data-undo-photo="${p}"]`).addEventListener("click", (e) => {
    if (state.photoOriginal) setPhoto(p, state.photoOriginal);
    e.target.classList.add("hidden");
    photoStatus(p, "Restored the original photo.");
  });
}

/* ============================ import / export ============================ */
let importType = "student";
let importPlan = null;

function openImport(type) {
  importType = type;
  importPlan = null;
  $("#import-title").textContent = `Import ${SPEC[type].label.toLowerCase()} (Excel or CSV)`;
  $("#import-file").value = "";
  $("#import-preview").innerHTML = "";
  $("#import-result").textContent = "";
  $("#btn-import-run").disabled = true;
  $("#btn-import-run").textContent = "Import";
  $("#dlg-import").showModal();
}
$("#btn-student-import").addEventListener("click", () => openImport("student"));
$("#btn-parent-import").addEventListener("click", () => openImport("parent"));
document.querySelectorAll("[data-template]").forEach((b) =>
  b.addEventListener("click", () => downloadTemplate(importType, b.dataset.template)));

async function buildImportPreview() {
  const file = $("#import-file").files[0];
  importPlan = null;
  $("#btn-import-run").disabled = true;
  $("#import-result").textContent = "";
  if (!file) { $("#import-preview").innerHTML = ""; return; }
  let table;
  try {
    table = await readTable(file);
  } catch (err) {
    $("#import-preview").innerHTML = `<p class="error">${esc(err.message)}</p>`;
    return;
  }
  const list = importType === "student" ? state.students : state.parents;
  const plan = prepareImport(importType, table, {
    existing: new Map(list.map((r) => [r._id, r])),
    studentIds: new Set(state.students.map((s) => s._id)),
    departments: state.settings.departments || [],
  });
  const skip = $("#import-mode").value === "skip";
  const toWrite = plan.records.filter((r) => r.isNew || !skip);
  const nNew = plan.records.filter((r) => r.isNew).length;
  const nUpd = plan.records.length - nNew;
  const nPhotos = toWrite.filter((r) => r.photo).length;
  const errs = plan.issues.filter((i) => i.level === "error");
  const warns = plan.issues.filter((i) => i.level === "warn");
  const fields = SPEC[importType].fields;
  const shown = plan.records.slice(0, 50);
  const cell = (v) => esc(Array.isArray(v) ? v.join("; ") : v ?? "");

  $("#import-preview").innerHTML = `
    <div class="import-summary">
      <span class="pill">${table.rows.length} rows in file</span>
      <span class="pill new">${nNew} new</span>
      <span class="pill upd">${nUpd} existing ${skip ? "(will be skipped)" : "(will be updated)"}</span>
      ${plan.withdrawn ? `<span class="pill">${plan.withdrawn} withdrawn (skipped)</span>` : ""}
      ${nPhotos ? `<span class="pill new">${nPhotos} photo links</span>` : ""}
      ${errs.length ? `<span class="pill err">${errs.length} skipped / errors</span>` : ""}
      ${warns.length ? `<span class="pill warn">${warns.length} warning${warns.length === 1 ? "" : "s"}</span>` : ""}
    </div>
    <p class="cols-map">Columns: ${plan.columns.filter((c) => !c.exportOnly).map((c) => c.field
      ? `<code>${esc(c.header)}</code>`
      : `<code class="unk" title="not imported">${esc(c.header)} ✕</code>`).join(" ")}
      ${plan.unknownColumns.length ? `<br><span class="muted">Columns marked ✕ are not recognised and will be ignored.</span>` : ""}</p>
    ${plan.issues.length ? `<ul class="issues">${plan.issues.slice(0, 200).map((i) =>
      `<li class="${i.level}">${i.row ? `Row ${i.row}: ` : ""}${esc(i.msg)}</li>`).join("")}</ul>` : ""}
    ${shown.length ? `<div class="preview-table"><table class="grid">
      <thead><tr><th>Row</th><th></th>${fields.map((f) => `<th>${esc(f.header)}</th>`).join("")}</tr></thead>
      <tbody>${shown.map((r) => `<tr><td>${r.row}</td>
        <td>${r.isNew ? '<span class="tag">new</span>' : '<span class="tag no">update</span>'}</td>
        ${fields.map((f) => `<td>${cell(f.photoLink ? (r.photo ? "🔗 link" : "") : r.data[f.key])}</td>`).join("")}</tr>`).join("")}</tbody></table></div>
      ${plan.records.length > shown.length ? `<p class="muted small">Showing the first ${shown.length} of ${plan.records.length}.</p>` : ""}` : ""}`;
  importPlan = { ...plan, toWrite };
  $("#btn-import-run").disabled = !toWrite.length;
  $("#btn-import-run").textContent = toWrite.length ? `Import ${toWrite.length}` : "Import";
}
$("#import-file").addEventListener("change", buildImportPreview);
$("#import-mode").addEventListener("change", buildImportPreview);

$("#import-form").addEventListener("submit", async (e) => {
  if (e.submitter?.value !== "import") return;
  e.preventDefault();
  if (!importPlan?.toWrite.length) return;
  const col = SPEC[importType].collection;
  const docs = importPlan.toWrite;
  $("#btn-import-run").disabled = true;
  let ok = 0;
  try {
    for (let i = 0; i < docs.length; i += 400) {
      const batch = writeBatch(db);
      for (const r of docs.slice(i, i + 400)) {
        const data = { ...r.data, updatedAt: serverTimestamp() };
        if (r.isNew) data.createdAt = serverTimestamp();
        batch.set(doc(db, col, r.id), data, { merge: true });
      }
      await batch.commit();
      ok += Math.min(400, docs.length - i);
      $("#import-result").textContent = `Imported ${ok} / ${docs.length}…`;
    }
    const nNew = docs.filter((r) => r.isNew).length;
    const done = `✔ Done: ${nNew} added, ${docs.length - nNew} updated.`;
    $("#import-result").textContent = done;
    const photoRes = await importPhotos(importType, col, docs, (msg) => { $("#import-result").textContent = `${done} ${msg}`; });
    $("#import-result").innerHTML = esc(done) + photoRes;
    importPlan = null;
    $("#import-file").value = "";
    $("#btn-import-run").textContent = "Import";
    await loadAll();
  } catch (err) {
    $("#import-result").textContent = `Import stopped after ${ok} records: ${err.message}`;
    $("#btn-import-run").disabled = false;
  }
});

/* ---------- photos from links in the import file ---------- */
// Google Drive share links → a direct image address.
function directImageUrl(u) {
  const m = u.match(/(?:drive|docs)\.google\.com\/(?:file\/d\/|open\?(?:[^#]*&)?id=|uc\?(?:[^#]*&)?id=|thumbnail\?(?:[^#]*&)?id=)([\w-]{10,})/);
  return m ? `https://drive.google.com/thumbnail?id=${m[1]}&sz=w1000` : u;
}
async function fetchImage(url) {
  let res;
  try {
    res = await fetch(directImageUrl(url), { mode: "cors", credentials: "omit", referrerPolicy: "no-referrer" });
  } catch {
    throw new Error("the website does not allow downloading (CORS) or is unreachable");
  }
  if (!res.ok) throw new Error(`the link answered HTTP ${res.status}`);
  const blob = await res.blob();
  if (!blob.type.startsWith("image/")) throw new Error("the link is not an image (is the file shared publicly?)");
  return blob;
}
// Downloads each record's photo link and saves it like an uploaded photo.
// A link already imported for that person (same address, photo present) is not downloaded again.
async function importPhotos(type, col, docs, progress) {
  const list = type === "student" ? state.students : state.parents;
  const byId = new Map(list.map((r) => [r._id, r]));
  const todo = docs.filter((r) => r.photo && !(byId.get(r.id)?.photoSrc === r.photo && byId.get(r.id)?.photoV));
  const same = docs.filter((r) => r.photo).length - todo.length;
  if (!todo.length) return same ? ` <span class="muted">${same} photo${same > 1 ? "s" : ""} unchanged.</span>` : "";
  const failed = [];
  let ok = 0, n = 0;
  const worker = async () => {
    while (todo.length) {
      const r = todo.shift();
      try {
        const blob = await resizeImage(await fetchImage(r.photo));
        const { thumb, photoV } = await savePhoto(type, r.id, blob);
        await setDoc(doc(db, col, r.id), { thumb, photoV, photoSrc: r.photo, photoAdj: null }, { merge: true });
        ok++;
      } catch (err) {
        failed.push({ r, msg: err.message });
      }
      progress(`Photos ${++n} / ${n + todo.length}…`);
    }
  };
  await Promise.all([worker(), worker(), worker(), worker()]);
  failed.sort((a, b) => a.r.row - b.r.row);
  return ` Photos: ${ok} saved${same ? `, ${same} unchanged` : ""}${failed.length ? `, <b class="error">${failed.length} failed</b>` : ""}.`
    + (failed.length ? `<ul class="issues">${failed.map((f) =>
      `<li class="error">Row ${f.r.row} (${esc(f.r.id)}): ${esc(f.msg)}</li>`).join("")}</ul>
      <span class="muted small">Add these photos from the person's Edit dialog, or check the links open in a private browser window.</span>` : "");
}

let exportType = "student";
const selectedIds = (type) =>
  $$(`#${type}-rows tr`).filter((tr) => tr.querySelector(".row-check").checked).map((tr) => tr.dataset.id);

function openExport(type) {
  exportType = type;
  const label = SPEC[type].label.toLowerCase();
  const all = type === "student" ? state.students : state.parents;
  const filtered = type === "student" ? filteredStudents() : filteredParents();
  const selected = selectedIds(type).length;
  $("#export-title").textContent = `Export ${label}`;
  $("#export-scope").innerHTML = `
    <option value="all">All ${label} (${all.length})</option>
    ${filtered.length !== all.length ? `<option value="filtered" selected>Current search / filter (${filtered.length})</option>` : ""}
    ${selected ? `<option value="selected" selected>Selected rows (${selected})</option>` : ""}`;
  $("#dlg-export").returnValue = "";
  $("#dlg-export").showModal();
}
$("#btn-student-export").addEventListener("click", () => openExport("student"));
$("#btn-parent-export").addEventListener("click", () => openExport("parent"));
$("#dlg-export").addEventListener("close", () => {
  if ($("#dlg-export").returnValue !== "export") return;
  const type = exportType;
  const scope = $("#export-scope").value;
  let recs = type === "student" ? state.students : state.parents;
  if (scope === "filtered") recs = type === "student" ? filteredStudents() : filteredParents();
  if (scope === "selected") {
    const ids = new Set(selectedIds(type));
    recs = recs.filter((r) => ids.has(r._id));
  }
  if (!recs.length) return toast("Nothing to export.", true);
  exportRecords(type, recs, $("#export-format").value, { studentById });
  toast(`Exported ${recs.length} ${SPEC[type].label.toLowerCase()}.`);
});

/* ============================ preview ============================ */
// Parents linked to a student (for the family card).
const parentsOf = (st) => state.parents.filter((p) => (p.studentIds || []).includes(st._id));

function cardSides(type, rec, s = state.settings, sampleKids = null) {
  const pair = type === "parent" ? pairOf(rec, state.parents, s) : null;
  // A father + mother card lists the children of both.
  const kidIds = pair ? [...new Set([...(pair.first.studentIds || []), ...(pair.second.studentIds || [])])] : rec.studentIds || [];
  const kids = type === "parent" ? sampleKids || kidIds.map(studentById).filter(Boolean) : [];
  const parents = type === "family" ? parentsOf(rec) : [];
  const builtIn = type === "student" ? [studentFront(rec, s), studentBack(rec, s)]
    : type === "family" ? [familyFront(rec, s), familyBack(rec, s, parents)]
    : [pair ? parentPairFront(pair, s) : parentFront(rec, s), parentBack(rec, s, kids)];
  const pc = type === "parent" ? pairContext(rec, pair) : null;
  const ctx = {
    vars: { ...buildVars(type, rec, s, type === "family" ? parents : kids), ...(pc?.vars || {}) },
    photoUrl: rec.photoUrl, photoAdj: rec.photoAdj, photoSources: pc?.photoSources, logoUrl: s.logoUrl,
    children: kids, parents,
    color: type === "student" ? studentColor(rec, s) : s.parentColor,
    settings: s,
  };
  return ["front", "back"].map((side, i) => {
    // Two parents on one card use the "2-parent front" design (the back is the normal parent back).
    const key = pair && side === "front" ? tplKey("parent2", "front", s.orientation) : tplKey(type, side, s.orientation);
    const tpl = state.templates[key];
    return tpl?.enabled ? renderTemplate(tpl, s.orientation, type, ctx) : builtIn[i];
  });
}

async function showPreview(type, rec) {
  await ensureCardPhotos([{ type, rec }]);
  $("#preview-body").innerHTML = cardSides(type, rec).join("");
  $("#dlg-preview").showModal();
  fitText($("#preview-body"));
}

/* ============================ print queue ============================ */
function saveQueue() {
  localStorage.setItem("printQueue", JSON.stringify(state.queue));
  $("#queue-count").textContent = state.queue.length;
}
function addToQueue(type, ids) {
  let n = 0;
  // Father and mother share one card, filed under the father.
  if (type === "parent") ids = [...new Set(ids.map((id) => cardOwner(state.parents.find((p) => p._id === id), state.parents, state.settings)?._id || id))];
  for (const id of ids) {
    if (!state.queue.some((q) => q.type === type && q.id === id)) { state.queue.push({ type, id }); n++; }
  }
  saveQueue();
  toast(`${n} card(s) added to print queue (${state.queue.length} total).`);
}
function removeFromQueue(type, id) {
  state.queue = state.queue.filter((q) => !(q.type === type && q.id === id));
  saveQueue();
}
const resolveQueue = () => {
  const seen = new Set();
  return state.queue.map((q) => {
    let rec = (q.type === "parent" ? state.parents : state.students).find((r) => r._id === q.id);
    if (rec && q.type === "parent") rec = cardOwner(rec, state.parents, state.settings);
    return { ...q, id: rec?._id || q.id, rec };
  }).filter((q) => q.rec && !seen.has(q.type + q.id) && seen.add(q.type + q.id));
};

async function renderQueue() {
  saveQueue();
  const items = resolveQueue();
  await ensureCardPhotos(items);
  $("#queue-empty").classList.toggle("hidden", items.length > 0);
  $("#queue-list").innerHTML = items.map((q) => {
    const [front, back] = cardSides(q.type, q.rec);
    return `<div class="queue-item">
      <div class="pair">${front}${back}</div>
      <div class="meta">
        <span><b>${esc(q.type === "parent" && pairOf(q.rec, state.parents, state.settings)
          ? [pairOf(q.rec, state.parents, state.settings).first.fullName, pairOf(q.rec, state.parents, state.settings).second.fullName].join(" & ")
          : q.rec.fullName)}</b> · ${q.type}</span>
        <button class="btn small danger" data-rm-type="${q.type}" data-rm-id="${esc(q.id)}">Remove</button>
      </div></div>`;
  }).join("");
  fitText($("#queue-list"));
}
$("#queue-list").addEventListener("click", (e) => {
  const b = e.target.closest("[data-rm-id]");
  if (!b) return;
  removeFromQueue(b.dataset.rmType, b.dataset.rmId);
  renderQueue();
});
$("#btn-queue-clear").addEventListener("click", () => {
  if (!state.queue.length || !confirm("Clear the print queue?")) return;
  state.queue = [];
  renderQueue();
});

$("#btn-print").addEventListener("click", async () => {
  const items = resolveQueue();
  if (!items.length) return toast("Print queue is empty.", true);
  const sides = $("#print-sides").value;
  const copies = Math.max(1, Math.min(10, +$("#print-copies").value || 1));
  await ensureCardPhotos(items);
  await printCards(items, sides, copies);

  if (!confirm(`Did the ${items.length} card(s) print correctly?\n\nOK = record as printed and clear the queue.\nCancel = keep the queue.`)) return;
  try {
    const batch = writeBatch(db);
    for (const q of items) {
      const col = q.type === "parent" ? "parents" : "students";
      if (q.type === "family") {
        // Family cards are counted separately from the student's own ID card.
        const familyPrintCount = (q.rec.familyPrintCount || 0) + copies;
        batch.update(doc(db, col, q.id), { familyPrintCount, familyLastPrintedAt: serverTimestamp(), familyLastPrintedYear: state.settings.academicYear || "" });
        q.rec.familyLastPrintedYear = state.settings.academicYear || "";
        q.rec.familyPrintCount = familyPrintCount;
      } else {
        // A father + mother card counts as printed for both parents.
        const pair = q.type === "parent" ? pairOf(q.rec, state.parents, state.settings) : null;
        for (const r of pair ? [pair.first, pair.second] : [q.rec]) {
          const printCount = (r.printCount || 0) + copies;
          batch.update(doc(db, col, r._id), { printCount, lastPrintedAt: serverTimestamp(), lastPrintedYear: state.settings.academicYear || "" });
          r.printCount = printCount;
          r.lastPrintedYear = state.settings.academicYear || "";
        }
      }
      batch.set(doc(collection(db, "printLogs")), {
        type: q.type,
        refId: q.id,
        cardId: q.rec.studentId || q.rec.parentId,
        name: (() => {
          const pair = q.type === "parent" ? pairOf(q.rec, state.parents, state.settings) : null;
          return pair ? `${pair.first.fullName} & ${pair.second.fullName}` : q.rec.fullName;
        })(),
        sides,
        copies,
        academicYear: state.settings.academicYear || "",
        printer: currentPrinter(),
        printedBy: state.user.email,
        printedAt: serverTimestamp(),
      });
    }
    await batch.commit();
    state.queue = [];
    renderQueue();
    renderStudents();
    renderParents();
    toast("Print recorded.");
  } catch (err) {
    toast("Could not record print: " + err.message, true);
  }
});

async function printCards(items, sides, copies) {
  const s = state.settings;
  const { w, h } = pageSize(s);
  const ox = +s.offsetX || 0, oy = +s.offsetY || 0, scale = (+s.bleed || 100) / 100;
  const pages = [];
  for (const q of items) {
    const [front, back] = cardSides(q.type, q.rec);
    for (let c = 0; c < copies; c++) {
      if (sides !== "back") pages.push(front);
      if (sides !== "front") pages.push(back);
    }
  }
  const wrap = (html) => `<div class="print-page" style="width:${w}mm;height:${h}mm">
    <div style="transform:translate(${ox}mm,${oy}mm) scale(${scale});transform-origin:center">${html}</div></div>`;

  let pageStyle = $("#page-style");
  if (!pageStyle) {
    pageStyle = document.createElement("style");
    pageStyle.id = "page-style";
    document.head.appendChild(pageStyle);
  }
  pageStyle.textContent = `@page { size: ${w}mm ${h}mm; margin: 0; }`;

  const area = $("#print-area");
  area.innerHTML = pages.map(wrap).join("");
  await Promise.all([...area.querySelectorAll("img")].map((img) =>
    img.complete ? null : new Promise((r) => { img.onload = img.onerror = r; })));
  // The print area is hidden on screen; show it off-screen so text can be measured and shrunk to fit.
  area.style.cssText = "display:block;position:absolute;left:-10000px;top:0";
  await khmerFont;
  await document.fonts.ready;
  fitText(area);
  area.style.cssText = "";
  window.print();
  area.innerHTML = "";
}

/* ============================ history ============================ */
/* ---------- printers ---------- */
// The printer is chosen in the Print queue and remembered on this computer.
const PRINTER_KEY = "idcard-printer";
function printerNames() {
  const names = [...(state.settings.printers || [])];
  for (const x of state.history || []) if (x.printer && !names.includes(x.printer)) names.push(x.printer);
  const mine = localStorage.getItem(PRINTER_KEY);
  if (mine && !names.includes(mine)) names.push(mine);
  return names;
}
function fillPrinterOptions() {
  $("#printer-options").innerHTML = printerNames().map((n) => `<option>${esc(n)}</option>`).join("");
  const inp = $("#print-printer");
  if (!inp.value) inp.value = localStorage.getItem(PRINTER_KEY) || (state.settings.printers || [])[0] || "";
}
const currentPrinter = () => $("#print-printer").value.trim();
$("#print-printer").addEventListener("change", (e) => {
  try { localStorage.setItem(PRINTER_KEY, e.target.value.trim()); } catch {}
});

/* ---------- history ---------- */
const HISTORY_COLS = 9;
function toDateValue(v) {
  if (!v) return null;
  if (v.toDate) return v.toDate();
  if (v.seconds !== undefined) return new Date(v.seconds * 1000);
  const d = new Date(v);
  return isNaN(d) ? null : d;
}
async function loadHistory() {
  const tb = $("#history-rows");
  tb.innerHTML = `<tr><td colspan="${HISTORY_COLS}" class="muted">Loading…</td></tr>`;
  try {
    const snap = await getDocs(query(collection(db, "printLogs"), orderBy("printedAt", "desc"), limit(2000)));
    state.history = snap.docs.map((d) => ({ _id: d.id, ...d.data() }))
      .sort((a, b) => (toDateValue(b.printedAt) || 0) - (toDateValue(a.printedAt) || 0));
    renderHistory();
  } catch (err) {
    tb.innerHTML = `<tr><td colspan="${HISTORY_COLS}" class="error">${esc(err.message)}</td></tr>`;
  }
}
function renderHistory() {
  const list = state.history || [];
  // filter menus
  const yr = $("#history-year").value, pr = $("#history-printer").value;
  $("#history-year").innerHTML = `<option value="">All years</option>` + [...new Set([...yearsOf(state.settings).map((y) => y.name),
    ...list.map((x) => x.academicYear).filter(Boolean)])].map((y) => `<option ${y === yr ? "selected" : ""}>${esc(y)}</option>`).join("");
  const printers = [...new Set(list.map((x) => x.printer || ""))];
  $("#history-printer").innerHTML = `<option value="">All printers</option>` +
    printers.filter(Boolean).map((p) => `<option ${p === pr ? "selected" : ""}>${esc(p)}</option>`).join("") +
    (printers.includes("") ? `<option value="__none" ${pr === "__none" ? "selected" : ""}>Printer not recorded</option>` : "");
  const q = $("#history-search").value.trim().toLowerCase();
  const ty = $("#history-type").value;
  const rows = list.filter((x) =>
    (!yr || x.academicYear === yr) &&
    (!pr || (pr === "__none" ? !x.printer : x.printer === pr)) &&
    (!ty || x.type === ty) &&
    (!q || [x.name, x.cardId, x.note].join(" ").toLowerCase().includes(q)));
  const cards = rows.reduce((n, x) => n + (+x.copies || 1), 0);
  $("#history-count").textContent = list.length ? `${rows.length} ${rows.length === 1 ? "entry" : "entries"} • ${cards} card${cards === 1 ? "" : "s"}` : "";
  const admin = state.role === "admin";
  $("#history-rows").innerHTML = rows.slice(0, 500).map((x) => {
    const when = toDateValue(x.printedAt);
    return `<tr data-id="${esc(x._id)}"><td>${esc(when ? when.toLocaleString() : "")}</td><td>${esc(x.academicYear || "")}</td><td>${esc(x.type)}</td>
      <td>${esc(x.cardId)}</td><td>${esc(x.name)}${x.note ? `<br><span class="muted small">${esc(x.note)}</span>` : ""}</td>
      <td>${esc(x.sides)}${x.copies > 1 ? ` ×${x.copies}` : ""}</td><td>${esc(x.printer || "")}</td>
      <td>${esc(x.printedBy)}${x.manual ? ` <span class="tag old" title="Added by hand">manual</span>` : ""}</td>
      <td class="actions">${admin && x.manual ? `<button class="btn small danger" data-hdel="${esc(x._id)}">Delete</button>` : ""}</td></tr>`;
  }).join("") || `<tr><td colspan="${HISTORY_COLS}" class="muted">${list.length ? "No entries match." : "No prints yet."}</td></tr>`;
  if (rows.length > 500) $("#history-rows").insertAdjacentHTML("beforeend",
    `<tr><td colspan="${HISTORY_COLS}" class="muted">Showing the first 500. Narrow the search to see more.</td></tr>`);
}
for (const id of ["#history-year", "#history-printer", "#history-type"]) $(id).addEventListener("change", renderHistory);
$("#history-search").addEventListener("input", renderHistory);
$("#history-rows").addEventListener("click", async (e) => {
  const id = e.target.dataset.hdel;
  if (!id || !confirm("Delete this manual history entry? (The person's print count is not changed.)")) return;
  try {
    await deleteDoc(doc(db, "printLogs", id));
    state.history = state.history.filter((x) => x._id !== id);
    renderHistory();
    toast("Entry deleted.");
  } catch (err) { toast("Delete failed: " + err.message, true); }
});

/* ---------- manual history entry ---------- */
const peopleFor = (type) => (type === "parent" ? state.parents : state.students);
const personLabel = (r, type) => `${type === "parent" ? r.parentId : r.studentId} — ${r.fullName}`;
function fillHistoryPeople() {
  const f = $("#history-form");
  $("#history-people").innerHTML = peopleFor(f.type.value).map((r) => `<option value="${esc(personLabel(r, f.type.value))}"></option>`).join("");
}
$("#btn-history-add").addEventListener("click", () => {
  const f = $("#history-form");
  f.reset();
  const now = new Date(); now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
  f.when.value = now.toISOString().slice(0, 16);
  f.printer.value = localStorage.getItem(PRINTER_KEY) || (state.settings.printers || [])[0] || "";
  $("#history-form-error").textContent = "";
  fillPrinterOptions();
  fillHistoryPeople();
  $("#dlg-history").returnValue = "";
  $("#dlg-history").showModal();
});
$("#history-form").type.addEventListener("change", () => { $("#history-form").person.value = ""; fillHistoryPeople(); });
$("#history-form").addEventListener("submit", async (e) => {
  if (e.submitter?.value !== "save") return;
  e.preventDefault();
  const f = $("#history-form");
  const type = f.type.value;
  const text = f.person.value.trim();
  const id = text.split(" — ")[0].trim().toLowerCase();
  const rec = peopleFor(type).find((r) => [r._id, r.studentId, r.parentId].some((v) => String(v ?? "").toLowerCase() === id))
    || peopleFor(type).find((r) => String(r.fullName || "").toLowerCase() === text.toLowerCase());
  if (!rec) { $("#history-form-error").textContent = "Pick a person from the list."; return; }
  const when = new Date(f.when.value);
  if (isNaN(when)) { $("#history-form-error").textContent = "Enter the date and time."; return; }
  const copies = Math.max(1, Math.min(10, +f.copies.value || 1));
  const year = yearForDate(yearsOf(state.settings), when)?.name || state.settings.academicYear || "";
  const entry = {
    type, refId: rec._id, cardId: rec.studentId || rec.parentId, name: rec.fullName,
    sides: f.sides.value, copies, printer: f.printer.value.trim(), academicYear: year,
    note: f.note.value.trim(), manual: true,
    printedBy: state.user.email, printedAt: when, addedAt: serverTimestamp(),
  };
  try {
    const ref = await addDoc(collection(db, "printLogs"), entry);
    if (f.count.checked) {
      const col = type === "parent" ? "parents" : "students";
      const upd = type === "family"
        ? { familyPrintCount: (rec.familyPrintCount || 0) + copies, familyLastPrintedAt: when, familyLastPrintedYear: year }
        : { printCount: (rec.printCount || 0) + copies, lastPrintedAt: when, lastPrintedYear: year };
      await updateDoc(doc(db, col, rec._id), upd);
      Object.assign(rec, upd);
      renderStudents(); renderParents();
    }
    state.history = [{ _id: ref?.id || String(Date.now()), ...entry }, ...(state.history || [])]
      .sort((a, b) => (toDateValue(b.printedAt) || 0) - (toDateValue(a.printedAt) || 0));
    $("#dlg-history").close("saved");
    renderHistory();
    toast("History entry added.");
  } catch (err) {
    $("#history-form-error").textContent = "Could not add: " + err.message;
  }
});

/* ============================ settings ============================ */
/* ---------- academic years editor (Settings) ---------- */
let yearDraft = [], yearCurrent = "";
function renderYearRows() {
  const admin = state.role === "admin", dis = admin ? "" : "disabled";
  const today = yearForDate(yearDraft);
  $("#year-rows").innerHTML = yearDraft.map((y, i) => `
    <tr data-i="${i}">
      <td class="center" data-label="Current"><input type="radio" name="__curYear" value="${i}" ${y.name === yearCurrent ? "checked" : ""} ${dis} /></td>
      <td data-label="Year"><input data-f="name" value="${esc(y.name)}" placeholder="2026-2027" ${dis} /></td>
      <td data-label="Starts"><input type="date" data-f="start" value="${esc(y.start || "")}" ${dis} /></td>
      <td data-label="Ends"><input type="date" data-f="end" value="${esc(y.end || "")}" ${dis} /></td>
      <td data-label="Cards valid until"><input type="date" data-f="validUntil" value="${esc(y.validUntil || "")}" ${dis} /></td>
      <td class="del">${admin && yearDraft.length > 1 && y.name !== yearCurrent ? `<button type="button" class="btn small danger" data-del="${i}">✕</button>` : ""}</td>
    </tr>`).join("");
  const cur = yearDraft.find((y) => y.name === yearCurrent);
  $("#year-note").textContent = today && cur && today !== cur
    ? `Today falls in ${today.name}. Select it as the current year when you start printing its cards.` : "";
  $("#btn-year-add").disabled = !admin;
}
$("#year-rows").addEventListener("input", (e) => {
  const tr = e.target.closest("tr[data-i]"), f = e.target.dataset.f;
  if (!tr || !f) return;
  const y = yearDraft[+tr.dataset.i];
  if (f === "name" && y.name === yearCurrent) yearCurrent = e.target.value.trim();
  y[f] = f === "name" ? e.target.value.trim() : e.target.value;
  // Keep "valid until" following the end date unless it was set separately.
  if (f === "end" && (!y._ownValid)) { y.validUntil = e.target.value; tr.querySelector('[data-f="validUntil"]').value = e.target.value; }
  if (f === "validUntil") y._ownValid = true;
  renderSettingsPreview();
});
$("#year-rows").addEventListener("change", (e) => {
  if (e.target.name === "__curYear") { yearCurrent = yearDraft[+e.target.value].name; renderYearRows(); renderSettingsPreview(); }
});
$("#year-rows").addEventListener("click", (e) => {
  const i = e.target.dataset.del;
  if (i === undefined) return;
  yearDraft.splice(+i, 1);
  renderYearRows();
});
$("#btn-year-add").addEventListener("click", () => {
  const last = [...yearDraft].sort((a, b) => String(a.start).localeCompare(String(b.start))).pop();
  const y = nextYear(last);
  if (yearDraft.some((x) => x.name === y.name)) return toast(`${y.name} is already in the list.`, true);
  yearDraft.push(y);
  renderYearRows();
  toast(`Added ${y.name}. Select it as current when the new year starts, then Save settings.`);
});

/** After switching year: offer to move cards' own valid-until dates that are earlier than the new year's date. */
async function offerValidUntilUpdate(prev, next) {
  if (!next.defaultValidUntil || prev.academicYear === next.academicYear) return;
  const target = next.defaultValidUntil;
  const old = [...state.students.map((r) => ["students", r]), ...state.parents.map((r) => ["parents", r])]
    .filter(([, r]) => r.validUntil && r.validUntil < target);
  if (!old.length) return;
  if (!confirm(`${old.length} student/parent record(s) have their own valid-until date earlier than ${fmtDate(target)}.\n\n` +
    `OK = clear their own date so their cards use ${next.academicYear}'s date.\nCancel = leave them as they are.`)) return;
  try {
    for (let i = 0; i < old.length; i += 400) {
      const batch = writeBatch(db);
      for (const [col, r] of old.slice(i, i + 400)) batch.update(doc(db, col, r._id), { validUntil: "" });
      await batch.commit();
    }
    old.forEach(([, r]) => (r.validUntil = ""));
    renderStudents(); renderParents();
    toast(`Updated ${old.length} record(s).`);
  } catch (err) {
    toast("Could not update valid-until dates: " + err.message, true);
  }
}

/* ---------- departments editor (Settings) ---------- */
let deptDraft = [];
function renderDeptRows() {
  const admin = state.role === "admin";
  $("#dept-rows").innerHTML = deptDraft.map((d, i) => `
    <tr data-i="${i}">
      <td data-label="Name"><input data-f="name" value="${esc(d.name)}" placeholder="Khmer Program" ${admin ? "" : "disabled"} /></td>
      <td data-label="Short label"><input data-f="short" value="${esc(d.short)}" placeholder="KH" ${admin ? "" : "disabled"} /></td>
      <td data-label="Name (2nd language)"><input data-f="nameLocal" value="${esc(d.nameLocal)}" ${admin ? "" : "disabled"} /></td>
      <td class="row" data-label="Card colour"><input type="color" data-f="color" value="${esc(d.color || "#1d4ed8")}" ${d.color ? "" : "disabled"} ${admin ? "" : "disabled"} />
        <label class="check"><input type="checkbox" data-usecolor ${d.color ? "checked" : ""} ${admin ? "" : "disabled"} /> use</label></td>
      <td class="del">${admin ? `<button type="button" class="btn small danger" data-del="${i}" title="Remove">✕</button>` : ""}</td>
    </tr>`).join("") || `<tr><td colspan="5" class="muted small">No departments yet.</td></tr>`;
}
$("#dept-rows").addEventListener("input", (e) => {
  const tr = e.target.closest("tr[data-i]");
  if (!tr) return;
  const d = deptDraft[+tr.dataset.i];
  if (e.target.dataset.usecolor !== undefined) {
    const c = tr.querySelector("[data-f=color]");
    c.disabled = !e.target.checked;
    d.color = e.target.checked ? c.value : "";
  } else if (e.target.dataset.f) {
    d[e.target.dataset.f] = e.target.value;
  }
  renderSettingsPreview();
});
$("#dept-rows").addEventListener("click", (e) => {
  const i = e.target.dataset.del;
  if (i === undefined) return;
  deptDraft.splice(+i, 1);
  renderDeptRows();
  renderSettingsPreview();
});
$("#btn-dept-add").addEventListener("click", () => {
  deptDraft.push({ name: "", short: "", nameLocal: "", color: "" });
  renderDeptRows();
  $("#dept-rows tr:last-child [data-f=name]")?.focus();
});

/* ---------- crop tool ---------- */
// Shape to start the crop box with: the card's photo shape (custom design or Settings).
function photoShapeFor(type) {
  const s = state.settings;
  const tpl = state.templates[tplKey(type, "front", s.orientation)];
  const el = tpl?.enabled && (tpl.elements || []).find((e) => e.type === "photo");
  if (el) return SHAPES[el.shape] ? el.shape : (Math.abs(el.w - el.h) < 0.5 ? "square" : "portrait");
  return shapeOf(s[`${type}PhotoShape`]);
}
async function runCrop(p) {
  let src = state.cropSource;
  if (!src) {
    if (state.editing?.photoV) await ensurePhotos(p, [state.editing]);
    const url = state.editing?.photoUrl;
    if (!url) return toast("Choose a photo first.", true);
    try {
      const res = await fetch(url);
      src = { blob: await res.blob(), box: null, shape: null };
    } catch {
      return toast("Can't read the saved photo. Choose the photo file again.", true);
    }
  }
  const res = await openCrop(src.blob, { shape: src.shape || photoShapeFor(p), box: src.box });
  if (!res) return;
  state.cropSource = { blob: src.blob, box: res.box, shape: res.shape };
  state.photoOriginal = res.blob;
  setPhoto(p, res.blob);
  setAdj(p, null);
  document.querySelector(`[data-undo-photo="${p}"]`).classList.add("hidden");
  photoStatus(p, "Cropped. Click Save to keep it.");
}

/* ---------- photo zoom / position in the Edit dialogs ---------- */
// The frame matches the photo shape on this card type's front (custom design or built-in).
function photoFrameFor(type) {
  const s = state.settings;
  const tpl = state.templates[tplKey(type, "front", s.orientation)];
  const el = tpl?.enabled && (tpl.elements || []).find((e) => e.type === "photo");
  if (el) return { aspect: (+el.w || 4) / (+el.h || 5), radius: elementRadius(el) || (+el.radius ? "8px" : "2px") };
  const sh = SHAPES[shapeOf(s[`${type}PhotoShape`])];
  return { aspect: sh.aspect, radius: sh.radius || "6px" };
}
function setAdj(p, a) {
  state.adj = { z: 1, x: 50, y: 50, ...(a || {}) };
  $(`#${p}-photo-preview`).style.cssText = adjStyle(state.adj);
  document.querySelector(`[data-zoom="${p}"]`).value = state.adj.z;
}
function initAdj(p, rec) {
  const f = photoFrameFor(p), frame = $(`#${p}-photo-frame`);
  frame.style.height = Math.round(110 / f.aspect) + "px";
  frame.style.borderRadius = f.radius;
  setAdj(p, rec?.photoAdj);
}
for (const p of ["student", "parent"]) {
  const frame = $(`#${p}-photo-frame`);
  let drag = null;
  frame.addEventListener("pointerdown", (e) => {
    drag = { px: e.clientX, py: e.clientY, x: state.adj.x, y: state.adj.y };
    frame.setPointerCapture(e.pointerId);
  });
  frame.addEventListener("pointermove", (e) => {
    if (!drag) return;
    // Dragging right shows more of the left side of the photo, like moving a print under a frame.
    const k = 100 / state.adj.z;
    const x = Math.min(100, Math.max(0, drag.x - ((e.clientX - drag.px) / frame.clientWidth) * k));
    const y = Math.min(100, Math.max(0, drag.y - ((e.clientY - drag.py) / frame.clientHeight) * k));
    setAdj(p, { ...state.adj, x, y });
  });
  const end = () => { drag = null; };
  frame.addEventListener("pointerup", end);
  frame.addEventListener("pointercancel", end);
  frame.addEventListener("wheel", (e) => {
    e.preventDefault();
    setAdj(p, { ...state.adj, z: Math.min(3, Math.max(1, state.adj.z * (1 - e.deltaY * 0.0015))) });
  }, { passive: false });
  document.querySelector(`[data-zoom="${p}"]`).addEventListener("input", (e) => setAdj(p, { ...state.adj, z: +e.target.value }));
  document.querySelector(`[data-adj-reset="${p}"]`).addEventListener("click", () => setAdj(p, null));
}

/* ============================ theme ============================ */
function applyBranding(s) {
  $("#brand-name").textContent = s.schoolName || "ID Card System";
  for (const id of ["#brand-logo", "#login-logo"]) {
    $(id).src = s.logoUrl || "";
    $(id).classList.toggle("hidden", !s.logoUrl);
  }
  $("#login-title").textContent = s.schoolName || "ID Card System";
  try { localStorage.setItem("idcard-brand", JSON.stringify({ name: s.schoolName || "", logo: s.logoUrl || "" })); } catch {}
  themeFromSettings(s).then(showThemeSwatches);
}
// Sign-in page: show the last known school name and logo.
try {
  const b = JSON.parse(localStorage.getItem("idcard-brand") || "null");
  if (b?.name) $("#login-title").textContent = b.name;
  if (b?.logo) { $("#login-logo").src = b.logo; $("#login-logo").classList.remove("hidden"); }
} catch {}

function showThemeSwatches() {
  const cs = getComputedStyle(document.documentElement);
  const p = cs.getPropertyValue("--primary").trim(), a = cs.getPropertyValue("--accent").trim();
  $("#theme-sw-primary").style.background = p;
  $("#theme-sw-accent").style.background = a;
  const mode = $("#settings-form").elements.themeMode?.value;
  $("#theme-note").textContent = mode === "logo" && !state.settings.logoUrl ? "Upload a logo to use its colours." : `${p} / ${a}`;
  $(".theme-custom").classList.toggle("hidden", mode !== "custom");
}
function previewTheme() {
  const s = readSettingsForm();
  themeFromSettings(s).then(showThemeSwatches);
}
$("#settings-form").addEventListener("change", (e) => {
  if (["themeMode", "themePrimary", "themeAccent"].includes(e.target.name)) previewTheme();
});
$("#btn-theme-cards").addEventListener("click", async () => {
  if (!state.settings.logoUrl) return toast("Upload a logo first.", true);
  const pal = await paletteFromImage(state.settings.logoUrl).catch(() => null);
  if (!pal) return toast("Could not find colours in the logo.", true);
  const f = $("#settings-form").elements;
  f.studentColor.value = pal.primary;
  f.parentColor.value = pal.accent;
  renderSettingsPreview();
  toast("Card colours set from the logo. Click Save settings to keep them.");
});

/* ---------- Khmer fonts ---------- */
function fillFontSelects() {
  const opts = khmerFontList();
  for (const sel of document.querySelectorAll("#settings-form .font-select")) {
    const v = sel.value;
    sel.innerHTML = opts.map(([f, n]) => `<option value="${esc(f)}">${esc(n)}</option>`).join("");
    sel.value = v;
  }
}
function showFontSamples() {
  const f = $("#settings-form").elements;
  for (const el of document.querySelectorAll(".font-sample[data-for]")) el.style.fontFamily = fontStack(f[el.dataset.for]?.value || "");
}
function renderFontList() {
  const list = uploadedFonts();
  const admin = state.role === "admin";
  $("#font-list").innerHTML = list.length ? list.map((u) => {
    const d = (state.fontDocs || []).find((x) => x.id === u.id) || {};
    return `<div class="font-item"><b>${esc(u.name)}</b>
      <span class="font-sample" style="font-family:${esc(fontStack(`'${u.family}'`))}">សាលារៀន ១២៣ ABC</span>
      <span class="muted">${d.size ? Math.round(d.size / 1024) + " KB" : ""}</span>
      ${admin ? `<button type="button" class="btn small danger" data-font-del="${esc(u.id)}">Delete</button>` : ""}</div>`;
  }).join("") : '<p class="muted small">No uploaded fonts.</p>';
}
async function reloadFonts() {
  const snap = await getDocs(collection(db, "fonts"));
  state.fontDocs = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  await registerFonts(state.fontDocs);
  fillFontSelects();
  renderFontList();
  showFontSamples();
}
$("#font-file").addEventListener("change", async (e) => {
  const file = e.target.files[0];
  e.target.value = "";
  if (!file) return;
  try {
    const font = await readFontFile(file);
    const id = font.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "font-" + Date.now();
    await setDoc(doc(db, "fonts", id), { ...font, addedBy: state.user.email, addedAt: serverTimestamp() });
    await reloadFonts();
    toast(`Font "${font.name}" added. Choose it here or in the Designer.`);
  } catch (err) {
    toast("Font upload failed: " + err.message, true);
  }
});
$("#font-list").addEventListener("click", async (e) => {
  const id = e.target.dataset.fontDel;
  if (!id) return;
  const name = uploadedFonts().find((u) => u.id === id)?.name || id;
  if (!confirm(`Delete the font "${name}"? Cards and designs that use it will fall back to the default Khmer font.`)) return;
  try {
    await deleteDoc(doc(db, "fonts", id));
    await reloadFonts();
    toast("Font deleted.");
  } catch (err) {
    toast("Delete failed: " + err.message, true);
  }
});
$("#settings-form").addEventListener("change", (e) => { if (e.target.classList.contains("font-select")) showFontSamples(); });

function fillSettingsForm() {
  fillFontSelects();
  deptDraft = (state.settings.departments || []).map((d) => ({ ...d }));
  renderDeptRows();
  yearDraft = yearsOf(state.settings).map((y) => ({ ...y, _ownValid: !!y.validUntil && y.validUntil !== y.end }));
  yearCurrent = state.settings.currentYear || yearDraft[yearDraft.length - 1]?.name || "";
  renderYearRows();
  const f = $("#settings-form");
  for (const el of f.elements) if (el.name && !el.name.startsWith("__")) el.value = state.settings[el.name] ?? "";
  f.printersText.value = (state.settings.printers || []).join("\n");
  const lp = $("#logo-preview");
  lp.src = state.settings.logoUrl || "";
  lp.classList.toggle("hidden", !state.settings.logoUrl);
  const admin = state.role === "admin";
  for (const el of f.elements) el.disabled = !admin;
  showThemeSwatches();
  renderFontList();
  showFontSamples();
}

function readSettingsForm() {
  const data = Object.fromEntries(new FormData($("#settings-form")).entries());
  for (const k of ["offsetX", "offsetY", "bleed"]) data[k] = Number(data[k]) || DEFAULT_SETTINGS[k];
  data.departments = deptDraft
    .map((d) => ({ name: String(d.name || "").trim(), short: String(d.short || "").trim(), nameLocal: String(d.nameLocal || "").trim(), color: d.color || "" }))
    .filter((d) => d.name);
  delete data.__curYear;
  data.printers = [...new Set(String(data.printersText || "").split("\n").map((x) => x.trim()).filter(Boolean))];
  delete data.printersText;
  data.academicYears = yearDraft.filter((y) => y.name).map(({ name, start, end, validUntil }) =>
    ({ name, start: start || "", end: end || "", validUntil: validUntil || end || "" }));
  data.currentYear = yearCurrent;
  return withCurrentYear({ ...state.settings, ...data });
}

async function renderSettingsPreview() {
  const s = readSettingsForm();
  await ensureCardPhotos([{ type: "student", rec: state.students[0] }, { type: "parent", rec: state.parents[0] }].filter((q) => q.rec));
  const [d1, d2] = s.departments;
  const demoStudent = state.students[0] || { studentId: "S-0001", fullName: "Sample Student", department: d1?.name, grade: "Grade 5", className: "A",
    department2: d2?.name, grade2: d2 ? "Level 3" : "", className2: d2 ? "B" : "", dob: "2016-04-12", bloodType: "O+", emergencyPhone: "012 345 678" };
  const demoParent = state.parents[0] || { parentId: "P-0001", fullName: "Sample Parent", relationship: "Mother", phone: "012 345 678", studentIds: [] };
  const kids = (demoParent.studentIds || []).map(studentById).filter(Boolean);
  $("#settings-preview").innerHTML = cardSides("student", demoStudent, s).join("") +
    cardSides("parent", demoParent, s, kids.length ? kids : [demoStudent]).join("");
  fitText($("#settings-preview"));
}
$("#settings-form").addEventListener("input", renderSettingsPreview);

$("#logo-file").addEventListener("change", async (e) => {
  const file = e.target.files[0];
  if (!file) return;
  try {
    state.settings.logoUrl = await fileToDataUrl(file, 400, "image/png");
    $("#logo-preview").src = state.settings.logoUrl;
    $("#logo-preview").classList.remove("hidden");
    renderSettingsPreview();
    previewTheme();
    toast("Logo uploaded. Click Save settings to keep it.");
  } catch (err) {
    toast("Logo upload failed: " + err.message, true);
  }
});

$("#settings-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const data = readSettingsForm();
  const names = data.academicYears.map((y) => y.name);
  if (new Set(names).size !== names.length) return toast("Two academic years have the same name.", true);
  if (data.academicYears.some((y) => y.start && y.end && y.start > y.end)) return toast("An academic year ends before it starts.", true);
  const prev = state.settings;
  try {
    await setDoc(doc(db, "settings", "school"), { ...data, updatedAt: serverTimestamp() });
    state.settings = data;
    applyBranding(data);
    fillSettingsForm();
    await offerValidUntilUpdate(prev, data);
    renderStudents(); renderParents();
    toast("Settings saved.");
  } catch (err) {
    toast("Save failed: " + err.message, true);
  }
});

/* ============================ designer ============================ */
const users = initUsers({ state, toast });

const designer = initDesigner({
  state,
  toast,
  loadPhotos: (type, rec) => ensureCardPhotos([{ type, rec }]),
  async saveTemplate(key, tpl) {
    await setDoc(doc(db, "templates", key), { ...tpl, updatedAt: serverTimestamp(), updatedBy: state.user.email });
    state.templates[key] = tpl;
  },
});

saveQueue();
