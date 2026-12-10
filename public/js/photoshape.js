// Photo shapes and per-person photo adjustment (zoom + position).
//
// Shapes are used by the built-in cards (Settings → Photo shape) and by the
// Designer's photo element. A person's adjustment is stored on their record as
// photoAdj = { z, x, y }: z = zoom (1–3), x/y = the point of the photo kept in
// view, in % (0–100, 50 = centre). Zooming and moving never leave an empty edge,
// because the photo always covers its frame.

export const SHAPES = {
  portrait: { label: "Portrait (4:5)", aspect: 4 / 5, radius: "" },
  square: { label: "Square", aspect: 1, radius: "" },
  rounded: { label: "Rounded square", aspect: 1, radius: "22%" },
  circle: { label: "Circle", aspect: 1, radius: "50%" },
  oval: { label: "Oval", aspect: 4 / 5, radius: "50%" },
};
export const shapeOf = (name) => SHAPES[name] ? name : "portrait";

const num = (v, d, lo, hi) => {
  const n = Number(v);
  return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : d;
};

/** Normalised adjustment, or null when it is the default (no change). */
export function cleanAdj(a) {
  if (!a) return null;
  const z = +num(a.z, 1, 1, 3).toFixed(3), x = +num(a.x, 50, 0, 100).toFixed(2), y = +num(a.y, 50, 0, 100).toFixed(2);
  return z === 1 && x === 50 && y === 50 ? null : { z, x, y };
}

/** Inline style for an <img> filling its frame with object-fit: cover. */
export function adjStyle(a, fit = "cover") {
  const c = fit === "cover" ? cleanAdj(a) : null;
  if (!c) return `object-fit:${fit}`;
  return `object-fit:cover;object-position:${c.x}% ${c.y}%;transform:scale(${c.z});transform-origin:${c.x}% ${c.y}%`;
}

/** Corner radius for a Designer photo element: shape wins over the element's own corner radius. */
export function elementRadius(e) {
  const r = SHAPES[e.shape]?.radius;
  return r || "";
}
