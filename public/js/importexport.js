import { parsePlates, legacyFields, vehiclesOf } from "./vehicles.js";
const plateTexts = (r) => vehiclesOf(r).map((v) => [v.province, v.plate].filter(Boolean).join(" "));
// Import and export of student / parent information (Excel .xlsx and CSV).
import { parseCsv } from "./csv.js";
import { readXlsx, writeXlsx } from "./xlsx.js";

// Column definitions. `aliases` are extra header names accepted on import
// (case, spaces, underscores and dashes are ignored).
const PHOTO_ALIASES = ["photo", "photourl", "photolink", "image", "imageurl", "imagelink", "picture", "pictureurl", "img"];
// The column layout (and order) follows the school's student list export:
// Student Id, Student Name (Khmer), Student EnName, Program 1, Grade 1, Program 2, Grade 2,
// Photo (web link), Phone 1, Phone 2, Enrollment status — then this system's extra columns.
export const SPEC = {
  student: {
    label: "Students", idField: "studentId", collection: "students",
    fields: [
      { key: "studentId", header: "Student Id", required: true, aliases: ["id", "studentid", "studentno", "studentnumber"] },
      { key: "fullNameLocal", header: "Student Name", aliases: ["namesecondlanguage", "namelocal", "localname", "khmername", "namekh", "studentnamekh"] },
      { key: "fullName", header: "Student EnName", required: true, aliases: ["fullname", "name", "studentenname", "enname", "englishname", "nameen", "studentnameen"] },
      { key: "department", header: "Program 1", dept: true, aliases: ["department", "dept", "department1", "dept1", "program", "programme", "program1", "programme1"] },
      { key: "grade", header: "Grade 1", aliases: ["grade", "level", "year", "grade1", "level1"] },
      { key: "department2", header: "Program 2", dept: true, aliases: ["department2", "dept2", "seconddepartment", "program2", "programme2"] },
      { key: "grade2", header: "Grade 2", aliases: ["grade2", "level2"] },
      { key: "photoSrc", header: "Photo", photoLink: true, aliases: PHOTO_ALIASES },
      { key: "emergencyPhone", header: "Phone 1", phone: true, aliases: ["emergencyphone", "emergency", "emergencycontact", "phone", "phone1", "phonenumber", "contactphone"] },
      { key: "phone2", header: "Phone 2", phone: true, aliases: ["phone2", "secondphone", "otherphone"] },
      { key: "enrollmentStatus", header: "Enrollment status", aliases: ["status", "enrollmentstatus", "enrolmentstatus", "studentstatus"] },
      { key: "className", header: "Class 1", aliases: ["class", "section", "classname", "room", "class1", "section1"] },
      { key: "className2", header: "Class 2", aliases: ["class2", "section2", "room2"] },
      { key: "gender", header: "Gender", aliases: ["sex"] },
      { key: "dob", header: "Date of Birth", date: true, aliases: ["birthdate", "birthday", "dateofbirth"] },
      { key: "bloodType", header: "Blood Type", aliases: ["blood", "bloodgroup"] },
      { key: "validUntil", header: "Valid Until", date: true, aliases: ["expiry", "expires", "expirydate"] },
    ],
    example: ["PP_EIS000001", "សុខ ដារ៉ា", "SOK DARA", "កម្មវិធីចំណេះទូទៅអន្តរជាតិ", "Grade 1", "កម្មវិធីចំណេះទូទៅភាសាខ្មែរ", "ថ្នាក់ទី ១",
      "https://example.com/photos/EIS000001.jpg", "012 345 678", "", "Active", "A", "", "Male", "2019-03-14", "O+", "2027-07-31"],
  },
  parent: {
    label: "Parents", idField: "parentId", collection: "parents",
    fields: [
      { key: "parentId", header: "Parent Id", required: true, aliases: ["id", "parentid", "guardianid"] },
      { key: "fullNameLocal", header: "Parent Name", aliases: ["namesecondlanguage", "namelocal", "localname", "khmername", "namekh", "parentnamekh"] },
      { key: "fullName", header: "Parent EnName", required: true, aliases: ["fullname", "name", "parentenname", "guardianenname", "enname", "englishname", "nameen"] },
      { key: "relationship", header: "Relationship", aliases: ["relation", "role"] },
      { key: "photoSrc", header: "Photo", photoLink: true, aliases: PHOTO_ALIASES },
      { key: "phone", header: "Phone 1", phone: true, aliases: ["phone", "phone1", "mobile", "phonenumber", "tel"] },
      { key: "phone2", header: "Phone 2", phone: true, aliases: ["phone2", "secondphone", "otherphone"] },
      { key: "transport", header: "Transportation", aliases: ["transport", "transporttype", "transportationtype", "vehicle", "vehicletype"] },
      { key: "plateNumber", header: "Plate Number", aliases: ["plate", "plateno", "platenumber", "plates", "platenumbers", "licenseplate", "carplate", "vehicleplate", "numberplate", "ស្លាកលេខឡាន", "ស្លាកលេខ"] },
      { key: "studentIds", header: "Student Ids", list: true, aliases: ["studentids", "children", "childrenids", "students", "studentid"] },
      { key: "validUntil", header: "Valid Until", date: true, aliases: ["expiry", "expires", "expirydate"] },
    ],
    example: ["PR_000001", "សុខ វណ្ណា", "SOK VANNA", "Father", "https://example.com/photos/PR000001.jpg", "012 345 678", "", "Car", "ភ្នំពេញ 2CE-8833; ប.មានជ័យ 2A-9366", "PP_EIS000001; PP_EIS000002", "2027-07-31"],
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
  // A sheet with a single name column ("Student Name", "Name") but no English-name column:
  // that column is the full name.
  if (!colField.some((f) => f?.key === "fullName")) {
    const i = colField.findIndex((f, j) => f?.key === "fullNameLocal" && !/kh|khmer|local|second/.test(norm(table.headers[j])));
    if (i >= 0) colField[i] = spec.fields.find((x) => x.key === "fullName");
  }
  // If two columns map to the same field, keep the first one.
  const seen = new Set();
  colField.forEach((f, i) => { if (f && seen.has(f.key)) colField[i] = null; else if (f) seen.add(f.key); });
  const columns = table.headers.map((h, i) => ({ header: h, field: colField[i]?.key || null }));
  const statusCol = colField.findIndex((f) => f?.key === "enrollmentStatus");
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
    if (statusCol >= 0 && /withdr/i.test(unguard(cells[statusCol]))) {
      if (cells.some((c) => String(c ?? "").trim())) withdrawn.push(row);
      return;
    }
    const data = {};
    let photo = "";
    colField.forEach((f, ci) => {
      if (!f) return;
      let v = unguard(cells[ci]).trim();
      if (v === "") return;
      if (f.photoLink) {
        // Downloaded after the import; photoSrc is saved only once the photo is.
        if (/^https?:\/\/\S+$/i.test(v)) photo = v;
        else issues.push({ row, level: "warn", msg: `Photo "${v.slice(0, 60)}" is not a web link (http… or https…); no photo imported` });
        return;
      }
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
    // Plate Number may hold several plates ("ភ្នំពេញ 2CE-8833; ប.មានជ័យ 2A-9366" or one per line).
    if (type === "parent" && (data.plateNumber || data.transport)) {
      data.vehicles = parsePlates(data.plateNumber || "", data.transport || "");
      if (!data.vehicles.length && data.transport) data.vehicles = [{ type: data.transport.split(/[;,]/)[0].trim(), province: "", plate: "" }];
      Object.assign(data, legacyFields(data.vehicles));
    }
    const id = safeId(data[spec.idField]);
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
    ...spec.fields.map((f) => (f.list ? (r[f.key] || []).join("; ")
      : type === "parent" && f.key === "plateNumber" ? plateTexts(r).join("; ")
      : type === "parent" && f.key === "transport" ? vehiclesOf(r).map((v) => v.type).join("; ")
      : r[f.key] ?? "")),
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
      : f.dept ? "Program (department) name or short label from Settings"
      : f.photoLink ? "Web link (https://…) to the photo. Downloaded during import. Google Drive files must be shared as 'Anyone with the link'."
      : f.key === "enrollmentStatus" ? "Rows with status Withdrawn are skipped"
      : f.key === "transport" ? "Car, Motorbike, Tuk-tuk, Bicycle, Walking, School bus, … (any text). For several vehicles: Car; Motorbike"
      : f.key === "plateNumber" ? "Province and plate, e.g. ភ្នំពេញ 2CE-8833. Several plates: one per line or separated by ; (ភ្នំពេញ 2CE-8833; ប.មានជ័យ 2A-9366)"
      : f.phone ? "A leading 0 removed by Excel is added back" : "",
  ])];
  download(writeXlsx([
    { name: spec.label, rows, widths: rows[0].map((h) => Math.max(14, h.length + 4)) },
    { name: "Help", rows: help, widths: [24, 10, 60] },
  ]), `${name}.xlsx`);
}
