// Import and export of student / parent information (Excel .xlsx and CSV).
import { parseCsv } from "./csv.js";
import { readXlsx, writeXlsx } from "./xlsx.js";

// Column definitions. `aliases` are extra header names accepted on import
// (case, spaces, underscores and dashes are ignored).
export const SPEC = {
  student: {
    label: "Students", idField: "studentId", collection: "students",
    fields: [
      { key: "studentId", header: "Student ID", required: true, aliases: ["id", "studentno", "studentnumber"] },
      { key: "fullName", header: "Full Name", required: true, aliases: ["name", "studentname", "studentenname", "enname", "englishname", "nameen", "studentnameen"] },
      { key: "fullNameLocal", header: "Name (Second Language)", aliases: ["namelocal", "localname", "khmername", "namekh"] },
      { key: "gender", header: "Gender", aliases: ["sex"] },
      { key: "dob", header: "Date of Birth", date: true, aliases: ["birthdate", "birthday", "dateofbirth"] },
      { key: "department", header: "Department", dept: true, aliases: ["dept", "department1", "dept1", "program", "programme", "program1"] },
      { key: "grade", header: "Grade", aliases: ["level", "year", "grade1", "level1"] },
      { key: "className", header: "Class", aliases: ["section", "classname", "room", "class1", "section1"] },
      { key: "department2", header: "Department 2", dept: true, aliases: ["dept2", "seconddepartment", "program2", "programme2"] },
      { key: "grade2", header: "Grade 2", aliases: ["level2"] },
      { key: "className2", header: "Class 2", aliases: ["section2", "room2"] },
      { key: "bloodType", header: "Blood Type", aliases: ["blood", "bloodgroup"] },
      { key: "emergencyPhone", header: "Emergency Phone", phone: true, aliases: ["emergency", "emergencycontact", "phone", "phone1", "phonenumber", "contactphone"] },
      { key: "validUntil", header: "Valid Until", date: true, aliases: ["expiry", "expires", "expirydate"] },
    ],
    example: ["S-0001", "Alex Kim", "", "Male", "2015-03-14", "Khmer Program", "Grade 5", "A", "English Program", "Level 3", "B", "O+", "012 345 678", "2027-07-31"],
  },
  parent: {
    label: "Parents", idField: "parentId", collection: "parents",
    fields: [
      { key: "parentId", header: "Parent ID", required: true, aliases: ["id", "guardianid"] },
      { key: "fullName", header: "Full Name", required: true, aliases: ["name", "parentname", "guardianname"] },
      { key: "fullNameLocal", header: "Name (Second Language)", aliases: ["namelocal", "localname", "khmername", "namekh"] },
      { key: "relationship", header: "Relationship", aliases: ["relation", "role"] },
      { key: "phone", header: "Phone", phone: true, aliases: ["mobile", "phonenumber", "tel"] },
      { key: "validUntil", header: "Valid Until", date: true, aliases: ["expiry", "expires", "expirydate"] },
      { key: "studentIds", header: "Student IDs", list: true, aliases: ["children", "childrenids", "students", "studentid"] },
    ],
    example: ["P-0001", "Daniel Kim", "", "Father", "012 345 678", "2027-07-31", "S-0001; S-0002"],
  },
};
// Read-only columns added to exports (ignored on import).
const EXTRA = {
  student: [["Printed", (r) => r.printCount || 0], ["Last Printed", (r) => tsToDate(r.lastPrintedAt)], ["Has Photo", (r) => (r.photoV ? "Yes" : "No")]],
  parent: [["Children Names", (r, ctx) => (r.studentIds || []).map((id) => ctx.studentById(id)?.fullName || `? ${id}`).join("; ")],
    ["Printed", (r) => r.printCount || 0], ["Last Printed", (r) => tsToDate(r.lastPrintedAt)], ["Has Photo", (r) => (r.photoV ? "Yes" : "No")]],
};

const norm = (h) => String(h ?? "").toLowerCase().replace(/[\s_\-().]/g, "");
export const safeId = (v) => String(v).trim().replace(/[\/#?\[\]]/g, "-");

function tsToDate(ts) {
  if (!ts) return "";
  const d = ts.toDate ? ts.toDate() : new Date(ts);
  return isNaN(d) ? "" : d.toISOString().slice(0, 10);
}

/* ---------------- value cleaning ---------------- */
const pad = (n) => String(n).padStart(2, "0");
const iso = (y, m, d) => {
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === +y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === +d ? `${y}-${pad(m)}-${pad(d)}` : null;
};
const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];

/** Normalise a date to YYYY-MM-DD. Returns null if it can't be understood. Day-first for d/m/y. */
export function normDate(v) {
  const s = String(v ?? "").trim();
  if (!s) return "";
  let m;
  if ((m = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})(?:[T ].*)?$/.exec(s))) return iso(+m[1], +m[2], +m[3]);
  if ((m = /^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})$/.exec(s))) return iso(+m[3], +m[2], +m[1]);
  if ((m = /^(\d{1,2})[\s-]([A-Za-z]{3,})[\s-,]*(\d{4})$/.exec(s))) {
    const mi = MONTHS.indexOf(m[2].slice(0, 3).toLowerCase());
    return mi >= 0 ? iso(+m[3], mi + 1, +m[1]) : null;
  }
  if ((m = /^([A-Za-z]{3,})\s+(\d{1,2}),?\s+(\d{4})$/.exec(s))) {
    const mi = MONTHS.indexOf(m[1].slice(0, 3).toLowerCase());
    return mi >= 0 ? iso(+m[3], mi + 1, +m[2]) : null;
  }
  if (/^\d+(\.\d+)?$/.test(s)) { // Excel serial date
    const n = Math.floor(+s);
    if (n > 59 && n < 80000) {
      const d = new Date(Date.UTC(1899, 11, 30) + n * 86400000);
      return d.toISOString().slice(0, 10);
    }
  }
  return null;
}

function normGender(v) {
  const s = String(v ?? "").trim().toLowerCase();
  if (["m", "male", "boy", "ប្រុស"].includes(s)) return "Male";
  if (["f", "female", "girl", "ស្រី"].includes(s)) return "Female";
  return String(v ?? "").trim();
}

// CSV values starting with = + - @ are prefixed with ' on export so Excel doesn't run them as formulas.
const unguard = (v) => String(v ?? "").replace(/^'(?=[=+\-@])/, "");

/* ---------------- reading files ---------------- */
export async function readTable(file) {
  const name = file.name.toLowerCase();
  if (name.endsWith(".xls")) throw new Error("Old .xls files are not supported. In Excel use File → Save As → Excel Workbook (.xlsx), or CSV.");
  let rows;
  if (name.endsWith(".xlsx")) {
    rows = (await readXlsx(await file.arrayBuffer())).rows;
  } else {
    const objs = parseCsv(await file.text());
    if (!objs.length) return { headers: [], rows: [] };
    const headers = Object.keys(objs[0]);
    rows = [headers, ...objs.map((o) => headers.map((h) => o[h]))];
  }
  rows = rows.filter((r) => r.some((v) => String(v ?? "").trim() !== ""));
  const [headers = [], ...body] = rows;
  return { headers: headers.map((h) => String(h ?? "").trim()), rows: body };
}

/**
 * Match columns, clean values and validate.
 * ctx: { existing: Map(id → record), studentIds: Set(student doc ids) }
 * Returns { columns, unknownColumns, records: [{ row, id, data, isNew }], issues: [{ row, level, msg }] }
 */
export function prepareImport(type, table, ctx) {
  const spec = SPEC[type];
  const lookup = new Map();
  for (const f of spec.fields) {
    for (const k of [f.key, f.header, ...(f.aliases || [])]) if (!lookup.has(norm(k))) lookup.set(norm(k), f);
  }
  const colField = table.headers.map((h) => lookup.get(norm(h)) || null);
  // Sheets with both a local-language name and an English name column
  // ("Student Name" + "Student EnName"): English goes to Full Name, the other to the second-language name.
  if (type === "student") {
    const EN = new Set(["studentenname", "enname", "englishname", "nameen", "studentnameen"]);
    const en = table.headers.findIndex((h) => EN.has(norm(h)));
    const hasLocal = colField.some((f) => f?.key === "fullNameLocal");
    if (en >= 0) colField.forEach((f, i) => {
      if (i !== en && f?.key === "fullName") colField[i] = hasLocal ? null : spec.fields.find((x) => x.key === "fullNameLocal");
    });
  }
  // Extra columns used during import but not stored as fields: a photo link and an enrollment status.
  const META = {
    photo: ["photo", "photourl", "photolink", "image", "imageurl", "imagelink", "picture", "pictureurl", "img"],
    status: ["status", "enrollmentstatus", "enrolmentstatus", "studentstatus"],
  };
  const metaCol = {};
  for (const [k, al] of Object.entries(META)) {
    const i = table.headers.findIndex((h, j) => !colField[j] && al.includes(norm(h)));
    if (i >= 0) metaCol[k] = i;
  }
  // If two columns map to the same field, keep the first one.
  const seen = new Set();
  colField.forEach((f, i) => { if (f && seen.has(f.key)) colField[i] = null; else if (f) seen.add(f.key); });
  const metaOf = (i) => Object.keys(metaCol).find((k) => metaCol[k] === i);
  const columns = table.headers.map((h, i) => ({ header: h, field: colField[i]?.key || (metaOf(i) ? `_${metaOf(i)}` : null) }));
  // Read-only columns from our own export are ignored silently.
  const exportOnly = new Set(EXTRA[type].map(([h]) => norm(h)));
  columns.forEach((c) => { if (!c.field && exportOnly.has(norm(c.header))) c.exportOnly = true; });
  const unknownColumns = columns.filter((c) => !c.field && !c.exportOnly && c.header).map((c) => c.header);

  const issues = [];
  const missing = spec.fields.filter((f) => f.required && !seen.has(f.key));
  if (missing.length) {
    issues.push({ row: 0, level: "error", msg: `Missing required column: ${missing.map((f) => f.header).join(", ")}` });
    return { columns, unknownColumns, records: [], issues };
  }

  const byId = new Map();
  const withdrawn = [];
  table.rows.forEach((cells, ri) => {
    const row = ri + 2; // spreadsheet row number (header is row 1)
    if (metaCol.status != null && /withdr/i.test(unguard(cells[metaCol.status]))) {
      if (cells.some((c) => String(c ?? "").trim())) withdrawn.push(row);
      return;
    }
    const data = {};
    colField.forEach((f, ci) => {
      if (!f) return;
      let v = unguard(cells[ci]).trim();
      if (v === "") return;
      if (f.date) {
        const d = normDate(v);
        if (d === null) { issues.push({ row, level: "warn", msg: `${f.header} "${v}" is not a date. Use YYYY-MM-DD. (left blank)` }); return; }
        v = d;
      }
      if (f.key === "gender") v = normGender(v);
      // Excel stores phone numbers typed as numbers without the leading 0 (93844505 → 093844505).
      if (f.phone && /^[1-9]\d{7,8}$/.test(v)) v = "0" + v;
      if (f.dept) {
        const d = (ctx.departments || []).find((x) =>
          [x.name, x.short, x.nameLocal].some((n) => String(n ?? "").trim().toLowerCase() === v.toLowerCase()));
        if (d) v = d.name;
        else if ((ctx.departments || []).length) issues.push({ row, level: "warn", msg: `${f.header} "${v}" is not in Settings → Departments (saved as written)` });
      }
      if (f.list) {
        v = v.split(/[;,|\n]/).map((x) => x.trim()).filter(Boolean).map(safeId);
        const unknown = v.filter((x) => !ctx.studentIds.has(x));
        if (unknown.length) issues.push({ row, level: "warn", msg: `Student ID not found: ${unknown.join(", ")} (linked anyway; add the student later)` });
      }
      data[f.key] = v;
    });
    if (!data[spec.idField] || !data.fullName) {
      issues.push({ row, level: "error", msg: `Skipped: ${!data[spec.idField] ? spec.fields[0].header : "Full Name"} is empty` });
      return;
    }
    const id = safeId(data[spec.idField]);
    let photo = metaCol.photo != null ? unguard(cells[metaCol.photo]).trim() : "";
    if (photo && !/^https?:\/\/\S+$/i.test(photo)) {
      issues.push({ row, level: "warn", msg: `Photo "${photo.slice(0, 60)}" is not a web link (http… or https…); no photo imported` });
      photo = "";
    }
    if (byId.has(id)) issues.push({ row, level: "warn", msg: `Duplicate ID ${data[spec.idField]} in the file: this row replaces row ${byId.get(id).row}` });
    byId.set(id, { row, id, data, photo, isNew: !ctx.existing.has(id) });
  });
  if (withdrawn.length) issues.unshift({ row: 0, level: "info",
    msg: `Skipped ${withdrawn.length} withdrawn student${withdrawn.length > 1 ? "s" : ""} (row${withdrawn.length > 1 ? "s" : ""} ${withdrawn.join(", ")})` });
  return { withdrawn: withdrawn.length, columns, unknownColumns, records: [...byId.values()].sort((a, b) => a.row - b.row), issues };
}

/* ---------------- export ---------------- */
function rowsFor(type, recs, ctx) {
  const spec = SPEC[type];
  const header = [...spec.fields.map((f) => f.header), ...EXTRA[type].map(([h]) => h)];
  const body = recs.map((r) => [
    ...spec.fields.map((f) => (f.list ? (r[f.key] || []).join("; ") : r[f.key] ?? "")),
    ...EXTRA[type].map(([, fn]) => fn(r, ctx)),
  ].map((v) => String(v ?? "")));
  return [header, ...body];
}

function toCsv(rows) {
  const cell = (v) => {
    let s = String(v ?? "");
    if (/^[=+\-@]/.test(s)) s = "'" + s;
    return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return "﻿" + rows.map((r) => r.map(cell).join(",")).join("\r\n") + "\r\n";
}

export function download(blob, filename) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 10000);
}

const today = () => new Date().toISOString().slice(0, 10);

export function exportRecords(type, recs, format, ctx) {
  const rows = rowsFor(type, recs, ctx);
  const base = `${SPEC[type].collection}_${today()}`;
  if (format === "csv") return download(new Blob([toCsv(rows)], { type: "text/csv;charset=utf-8" }), `${base}.csv`);
  const widths = rows[0].map((h, i) => Math.min(40, Math.max(10, h.length + 2, ...rows.slice(1, 200).map((r) => (r[i] || "").length + 2))));
  download(writeXlsx([{ name: SPEC[type].label, rows, widths }]), `${base}.xlsx`);
}

export function downloadTemplate(type, format) {
  const spec = SPEC[type];
  const rows = [spec.fields.map((f) => f.header), spec.example];
  const name = `${spec.collection}_import_template`;
  if (format === "csv") return download(new Blob([toCsv(rows)], { type: "text/csv;charset=utf-8" }), `${name}.csv`);
  const help = [["Column", "Required", "Notes"], ...spec.fields.map((f) => [
    f.header, f.required ? "Yes" : "",
    f.date ? "Date: YYYY-MM-DD (also accepts DD/MM/YYYY or an Excel date)"
      : f.list ? "Student IDs separated by ;" : f.key === "gender" ? "Male / Female (M / F)"
      : f.dept ? "Department name or short label from Settings, e.g. Khmer Program / KH" : "",
  ])];
  download(writeXlsx([
    { name: spec.label, rows, widths: rows[0].map((h) => Math.max(14, h.length + 4)) },
    { name: "Help", rows: help, widths: [24, 10, 60] },
  ]), `${name}.xlsx`);
}
