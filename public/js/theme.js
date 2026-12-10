// App colour theme taken from the school logo.
// The logo's main colour becomes the primary colour (top bar, buttons, active tab)
// and its strongest contrasting colour becomes the accent.

const DEFAULT = { primary: "#1d4ed8", accent: "#f59e0b" };
const CACHE = "idcard-theme";

const hex = (r, g, b) => "#" + [r, g, b].map((v) => Math.round(v).toString(16).padStart(2, "0")).join("");
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));

function hsl([r, g, b]) {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2, d = max - min;
  if (!d) return [0, 0, l];
  const s = d / (1 - Math.abs(2 * l - 1));
  let h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [(h * 60 + 360) % 360, s, l];
}
function fromHsl(h, s, l) {
  const c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs(((h / 60) % 2) - 1)), m = l - c / 2;
  const [r, g, b] = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
  return hex((r + m) * 255, (g + m) * 255, (b + m) * 255);
}
const lum = (h) => {
  const [r, g, b] = rgb(h).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
const hueDist = (a, b) => { const d = Math.abs(a - b) % 360; return d > 180 ? 360 - d : d; };

/** Pick { primary, accent } from an image (data URL or same-origin URL). */
export async function paletteFromImage(src) {
  const img = new Image();
  img.src = src;
  await img.decode();
  const n = 64, c = document.createElement("canvas");
  c.width = c.height = n;
  const ctx = c.getContext("2d", { willReadFrequently: true });
  ctx.drawImage(img, 0, 0, n, n);
  const px = ctx.getImageData(0, 0, n, n).data;
  const buckets = new Map();
  for (let i = 0; i < px.length; i += 4) {
    if (px[i + 3] < 200) continue;
    const [h, s, l] = hsl([px[i], px[i + 1], px[i + 2]]);
    if (s < 0.25 || l < 0.08 || l > 0.92) continue; // skip white, black and greys
    const key = Math.round(h / 15) % 24;
    const b = buckets.get(key) || { n: 0, r: 0, g: 0, b: 0 };
    b.n++; b.r += px[i]; b.g += px[i + 1]; b.b += px[i + 2];
    buckets.set(key, b);
  }
  const cols = [...buckets.values()].filter((b) => b.n >= 8)
    .map((b) => { const c = [b.r / b.n, b.g / b.n, b.b / b.n]; return { n: b.n, hex: hex(...c), hsl: hsl(c) }; })
    .sort((a, b) => b.n - a.n);
  if (!cols.length) return null;
  const main = cols[0];
  const other = cols.find((c) => hueDist(c.hsl[0], main.hsl[0]) > 40);
  return { primary: usable(main.hsl), accent: other ? other.hex : DEFAULT.accent };
}

// Make sure white text stays readable on the primary colour.
function usable([h, s, l]) {
  let out = fromHsl(h, s, l);
  while (contrast(out, "#ffffff") < 4.5 && l > 0.1) { l -= 0.04; out = fromHsl(h, s, l); }
  return out;
}

export function applyTheme(t) {
  t = t && /^#[0-9a-f]{6}$/i.test(t.primary || "") ? t : DEFAULT;
  const accent = /^#[0-9a-f]{6}$/i.test(t.accent || "") ? t.accent : DEFAULT.accent;
  const [h, s] = hsl(rgb(t.primary));
  const r = document.documentElement.style;
  r.setProperty("--primary", t.primary);
  r.setProperty("--accent", accent);
  r.setProperty("--on-accent", contrast(accent, "#ffffff") >= 3 ? "#ffffff" : "#111827");
  r.setProperty("--primary-soft", fromHsl(h, Math.min(s, 0.7), 0.94));
  r.setProperty("--primary-softer", fromHsl(h, Math.min(s, 0.5), 0.975));
  r.setProperty("--bg", fromHsl(h, Math.min(s, 0.3), 0.97));
  try { localStorage.setItem(CACHE, JSON.stringify({ primary: t.primary, accent })); } catch {}
}

/** Theme from the cache, so the sign-in page already has the school colours. */
export function applyCachedTheme() {
  try { applyTheme(JSON.parse(localStorage.getItem(CACHE) || "null")); } catch { applyTheme(null); }
}

/** Work out the theme for the current settings and apply it. */
export async function themeFromSettings(s) {
  if (s.themeMode === "custom") return applyTheme({ primary: s.themePrimary, accent: s.themeAccent });
  if (s.themeMode === "classic" || !s.logoUrl) return applyTheme(null);
  try { applyTheme((await paletteFromImage(s.logoUrl)) || null); } catch { applyTheme(null); }
}
