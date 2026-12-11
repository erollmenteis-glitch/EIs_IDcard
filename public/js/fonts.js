// Fonts for cards: built-in Latin fonts, the Khmer fonts bundled in css/fonts.css,
// and fonts an admin uploads (e.g. Khmer OS Muol Light from a Windows PC), which
// are stored in Firestore (`fonts` collection) so every computer prints the same.

// Single quotes only: these values go inside style="..." attributes.
const TAIL = ", 'Card Khmer', 'Segoe UI', Arial, sans-serif";

export const BASE_FONTS = [
  ["", "Default (Segoe UI / Arial)"],
  ["Arial, Helvetica, sans-serif", "Arial"],
  ["'Times New Roman', Times, serif", "Times New Roman"],
  ["Georgia, serif", "Georgia"],
  ["Verdana, sans-serif", "Verdana"],
  ["Tahoma, sans-serif", "Tahoma"],
  ["'Trebuchet MS', sans-serif", "Trebuchet MS"],
  ["Impact, sans-serif", "Impact"],
  ["'Courier New', monospace", "Courier New"],
  ["'Khmer OS Battambang', 'Noto Sans Khmer', sans-serif", "Khmer OS Battambang (if installed)"],
];

// [CSS family, label, sample-friendly note]
export const KHMER_FONTS = [
  ["'KH Moul'", "Khmer OS Muol Light / Moul"],
  ["'KH Moul Bold'", "Khmer OS Muol / Moul"],
  ["'KH Moulpali'", "Moulpali"],
  ["'KH Koulen'", "Koulen"],
  ["'KH Bokor'", "Bokor"],
  ["'KH Dangrek'", "Dangrek"],
  ["'KH Siemreap'", "Khmer OS Siemreap"],
  ["'KH Battambang'", "Khmer OS Battambang"],
  ["'KH Hanuman'", "Hanuman"],
  ["'KH Kantumruy'", "Kantumruy Pro"],
  ["'Card Khmer'", "Noto Sans Khmer (default)"],
];

let uploaded = []; // [{ id, name, family }]

export const familyOf = (id) => `UF ${id}`;
const quote = (f) => `'${f}'`;

// Every font offered in the Designer and Settings.
export function fontList() {
  return [
    ...BASE_FONTS,
    ...KHMER_FONTS.map(([f, n]) => [f, "ខ្មែរ · " + n]),
    ...uploaded.map((u) => [quote(u.family), "⬆ " + u.name]),
  ];
}

export function khmerFontList() {
  return [["", "Default (Noto Sans Khmer)"], ...KHMER_FONTS.filter(([f]) => f !== "'Card Khmer'"), ...uploaded.map((u) => [quote(u.family), "⬆ " + u.name])];
}

// The font-family value for a chosen font, with fallbacks for Latin text and missing glyphs.
export const fontStack = (f) => (f ? f + TAIL : "");

// Register uploaded fonts (docs from Firestore) with the browser.
export async function registerFonts(docs) {
  uploaded = [];
  for (const d of docs) {
    if (!d.data) continue;
    const family = familyOf(d.id);
    try {
      const face = new FontFace(family, `url(${d.data})`);
      document.fonts.add(await face.load());
      uploaded.push({ id: d.id, name: d.name || d.id, family });
    } catch (e) {
      console.warn("Font could not be loaded:", d.name, e);
      uploaded.push({ id: d.id, name: (d.name || d.id) + " (failed to load)", family, failed: true });
    }
  }
  return uploaded;
}

export const uploadedFonts = () => uploaded.slice();

// Read a font file the admin chose; checks it really is a font the browser can use.
export const MAX_FONT_BYTES = 700 * 1024;
export async function readFontFile(file) {
  if (file.size > MAX_FONT_BYTES) throw new Error(`"${file.name}" is ${Math.round(file.size / 1024)} KB. The limit is ${MAX_FONT_BYTES / 1024} KB.`);
  if (!/\.(ttf|otf|woff2?)$/i.test(file.name)) throw new Error("Choose a .ttf, .otf, .woff or .woff2 font file.");
  const data = await new Promise((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(r.result);
    r.onerror = () => rej(new Error("Could not read the file."));
    r.readAsDataURL(file);
  });
  try { await new FontFace("check-" + Date.now(), `url(${data})`).load(); }
  catch { throw new Error(`"${file.name}" is not a font file the browser can use.`); }
  const name = file.name.replace(/\.(ttf|otf|woff2?)$/i, "").replace(/[_-]+/g, " ").trim();
  return { name, data, size: file.size, fileName: file.name };
}

// CSS variables for the built-in card layouts (Khmer school name / Khmer names).
export function cardFontVars(s) {
  let v = "";
  if (s.khmerTitleFont) v += `--kh-title:${fontStack(s.khmerTitleFont)};`;
  if (s.khmerNameFont) v += `--kh-name:${fontStack(s.khmerNameFont)};`;
  return v;
}
