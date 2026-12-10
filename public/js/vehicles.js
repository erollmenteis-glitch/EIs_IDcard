// Parent vehicles: a list of { type, province, plate }, e.g. { type: "Car", province: "ភ្នំពេញ", plate: "2CE-8833" }.
// Older records have one `transport` + `plateNumber`; vehiclesOf() turns those into the list.

// Cambodian provinces as written on number plates (short forms such as ប.មានជ័យ are fine too).
export const PROVINCES = [
  "ភ្នំពេញ", "បន្ទាយមានជ័យ", "ប.មានជ័យ", "បាត់ដំបង", "កំពង់ចាម", "កំពង់ឆ្នាំង", "កំពង់ស្ពឺ", "កំពង់ធំ", "កំពត", "កណ្ដាល",
  "កែប", "កោះកុង", "ក្រចេះ", "មណ្ឌលគិរី", "ឧត្តរមានជ័យ", "ប៉ៃលិន", "ព្រះសីហនុ", "ព្រះវិហារ", "ពោធិ៍សាត់", "ព្រៃវែង",
  "រតនគិរី", "សៀមរាប", "ស្ទឹងត្រែង", "ស្វាយរៀង", "តាកែវ", "ត្បូងឃ្មុំ", "រដ្ឋ", "Phnom Penh",
];
export const TYPES = ["Car", "Motorbike", "Tuk-tuk", "Van", "Bicycle", "School bus", "Walking"];

/** "2d- 8880" → "2D-8880"; "2CE 8833" stays readable as "2CE-8833". */
export function normPlate(v) {
  let s = String(v ?? "").trim().toUpperCase().replace(/\s*-\s*/g, "-").replace(/\s+/g, " ");
  s = s.replace(/^(\d{1,2}[A-Z]{1,3}) (\d{3,4})$/, "$1-$2");
  return s;
}

// A plate such as 2CE-8833, 1A 2345 or 2D- 8880.
const PLATE_RE = /(\d{1,2}\s*[A-Zក-៿]{1,3}\s*-?\s*\d{3,4})\s*$/i;

/** Read one line: "ភ្នំពេញ 2CE-8833", "- ប.មានជ័យ 2D- 8880", "Motorbike: Phnom Penh 1A-2345". */
export function parsePlateLine(line, type = "") {
  let s = String(line ?? "").replace(/^[\s\-–•*·]+/, "").trim();
  if (!s) return null;
  // Drop a leading label such as "ស្លាកលេខឡាន:" or "Plate:" (but keep "Motorbike:" as the type).
  const lab = s.match(/^([^:：]{1,30})[:：]\s*(.*)$/);
  if (lab) {
    const t = TYPES.find((x) => x.toLowerCase() === lab[1].trim().toLowerCase());
    if (t) type = t;
    s = lab[2].trim();
    if (!s) return null;
  }
  const m = s.match(PLATE_RE);
  if (!m) return { type, province: "", plate: normPlate(s) };
  return { type, province: s.slice(0, m.index).replace(/[\s,:\-–]+$/, "").trim(), plate: normPlate(m[1]) };
}

/** Several plates in one text: one per line, or separated by ";". `types` may be one type or "Car; Motorbike". */
export function parsePlates(text, types = "") {
  const t = String(types ?? "").split(/[;\n]/).map((x) => x.trim());
  return String(text ?? "").split(/[;\n]+/).map((line, i) => parsePlateLine(line, t[i] ?? t[0] ?? ""))
    .filter((v) => v && (v.plate || v.province));
}

export function cleanVehicles(list) {
  return (list || []).map((v) => ({ type: String(v.type ?? "").trim(), province: String(v.province ?? "").trim(), plate: normPlate(v.plate) }))
    .filter((v) => v.plate || v.province || v.type);
}

/** The parent's vehicles, including records saved before vehicle lists existed. */
export function vehiclesOf(p) {
  if (!p) return [];
  if (Array.isArray(p.vehicles) && p.vehicles.length) return p.vehicles;
  if (p.plateNumber) return parsePlates(p.plateNumber, p.transport);
  return p.transport ? [{ type: p.transport, province: "", plate: "" }] : [];
}

/** "ភ្នំពេញ 2CE-8833" (the type is added only when there's no plate, e.g. "Walking"). */
export const plateText = (v) => [v.province, v.plate].filter(Boolean).join(" ") || v.type || "";

export const plateLines = (p) => vehiclesOf(p).map(plateText).filter(Boolean);

/** Fields kept for search, exports and older designs: plateNumber = all plates, transport = the types. */
export function legacyFields(vs) {
  return {
    plateNumber: vs.map((v) => [v.province, v.plate].filter(Boolean).join(" ")).filter(Boolean).join("; "),
    transport: [...new Set(vs.map((v) => v.type).filter(Boolean))].join(", "),
  };
}

/** Cards show at most this many plates (the Parents list and exports keep them all). */
export const CARD_PLATES = 3;
export const cardPlates = (...people) => [...new Set(people.flatMap((p) => plateLines(p)))].slice(0, CARD_PLATES);
