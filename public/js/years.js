// Academic years: a list of { name, start, end, validUntil } with one current year.
// The current year sets settings.academicYear (printed on cards) and
// settings.defaultValidUntil (the valid-until date of cards without their own date).

const iso = (d) => d.toISOString().slice(0, 10);
const addYears = (s, n) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s || "")) return "";
  const [y, m, d] = s.split("-").map(Number);
  const last = new Date(Date.UTC(y + n, m, 0)).getUTCDate(); // e.g. 29 Feb -> 28 Feb
  return iso(new Date(Date.UTC(y + n, m - 1, Math.min(d, last))));
};

/** The year list, creating one from the old single academicYear field if needed. */
export function yearsOf(s) {
  if (Array.isArray(s.academicYears) && s.academicYears.length) return s.academicYears;
  const name = s.academicYear || "";
  if (!name) return [];
  const m = name.match(/(\d{4})\D+(\d{4})/);
  const end = s.defaultValidUntil || (m ? `${m[2]}-07-31` : "");
  const start = m ? `${m[1]}-08-01` : "";
  return [{ name, start, end, validUntil: s.defaultValidUntil || end }];
}

/** Suggest the year after `y`: names like 2026-2027 move on by one, dates by one year. */
export function nextYear(y) {
  if (!y) {
    const t = new Date(), a = t.getUTCMonth() >= 6 ? t.getUTCFullYear() : t.getUTCFullYear() - 1;
    return { name: `${a}-${a + 1}`, start: `${a}-08-01`, end: `${a + 1}-07-31`, validUntil: `${a + 1}-07-31` };
  }
  const name = String(y.name || "").replace(/\d{4}/g, (x) => String(+x + 1));
  return { name: name === y.name ? `${y.name} (next)` : name, start: addYears(y.start, 1), end: addYears(y.end, 1), validUntil: addYears(y.validUntil, 1) };
}

/** Apply the current year to the derived card fields. */
export function withCurrentYear(s) {
  const years = yearsOf(s);
  const cur = years.find((y) => y.name === s.currentYear) || years[years.length - 1];
  if (!cur) return s;
  return { ...s, academicYears: years, currentYear: cur.name, academicYear: cur.name, defaultValidUntil: cur.validUntil || cur.end || s.defaultValidUntil };
}

/** The year whose dates contain today, if any. */
export function yearForDate(years, date = new Date()) {
  const t = iso(date);
  return years.find((y) => y.start && y.end && y.start <= t && t <= y.end) || null;
}

/** Was this record's own card (or family card) printed in the current year? */
export function printedThisYear(r, s, family = false) {
  if (!s.academicYear) return false;
  const yr = family ? r.familyLastPrintedYear : r.lastPrintedYear;
  if (yr) return yr === s.academicYear;
  // Printed before years were tracked: go by the print date.
  const at = family ? r.familyLastPrintedAt : r.lastPrintedAt;
  const d = at?.toDate ? at.toDate() : at ? new Date(at.seconds ? at.seconds * 1000 : at) : null;
  const cur = yearsOf(s).find((y) => y.name === s.academicYear);
  if (!d || isNaN(d) || !cur?.start || !cur?.end) return false;
  const t = iso(d);
  return cur.start <= t && t <= cur.end;
}
