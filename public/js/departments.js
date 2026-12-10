// Departments (e.g. "Khmer Program", "English Program").
// A student has a main study (department, grade, className) and an optional
// second study (department2, grade2, className2).
// Departments are configured in Settings: settings.departments = [{ name, short, nameLocal, color }]

export function findDept(name, s) {
  const n = String(name ?? "").trim().toLowerCase();
  if (!n) return null;
  return (s.departments || []).find((d) =>
    [d.name, d.short, d.nameLocal].some((x) => String(x ?? "").trim().toLowerCase() === n)) || null;
}

/** The student's studies (0, 1 or 2) with labels ready for the card. */
export function studies(st, s) {
  const out = [];
  for (const [dk, gk, ck] of [["department", "grade", "className"], ["department2", "grade2", "className2"]]) {
    const deptName = String(st[dk] ?? "").trim();
    const grade = String(st[gk] ?? "").trim(), className = String(st[ck] ?? "").trim();
    if (!deptName && !grade && !className) continue;
    const d = findDept(deptName, s);
    const gradeClass = [grade, className].filter(Boolean).join(" / ");
    const label = d?.short || d?.name || deptName || "Grade";
    out.push({
      department: d?.name || deptName,
      departmentLocal: d?.nameLocal || "",
      short: d?.short || d?.name || deptName,
      color: d?.color || "",
      grade, className, gradeClass, label,
      text: gradeClass ? `${label}: ${gradeClass}` : label,
    });
  }
  return out;
}

/** One-line summary, e.g. "KH Grade 5 / A • EN Level 3 / B". */
export function studySummary(st, s) {
  return studies(st, s).map((x) => [x.short, x.gradeClass].filter(Boolean).join(" ")).join(" • ");
}

/** Card colour: the main department's colour if it has one, otherwise the student card colour. */
export function studentColor(st, s) {
  return findDept(st.department, s)?.color || s.studentColor || "#1d4ed8";
}
