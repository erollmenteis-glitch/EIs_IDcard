// Father + mother pairing for the parent card.
//
// Parents are separate records. Two parents are a pair when one is the Father
// and the other the Mother and they share at least one child (Student Ids).
// With Settings → "Parent card" = "Father & mother on one card" (the default),
// the pair gets a single card showing both, and the father's record is the
// card's main record (its ID is in the QR code).

const FATHER = /^(father|dad|daddy|papa|ឪពុក|ពុក|បិតា)$/i;
const MOTHER = /^(mother|mom|mum|mommy|mama|ម្ដាយ|ម្តាយ|ម៉ែ|មាតា)$/i;

export function roleOf(p) {
  const r = String(p?.relationship ?? "").trim();
  return FATHER.test(r) ? "father" : MOTHER.test(r) ? "mother" : "";
}

/** { father, mother } when this parent has a partner on the card, otherwise null. */
export function pairOf(p, parents, settings) {
  if (!p || settings?.parentCardMode === "single") return null;
  const role = roleOf(p);
  if (!role) return null;
  const kids = new Set(p.studentIds || []);
  if (!kids.size) return null;
  const want = role === "father" ? "mother" : "father";
  const other = parents.find((x) => x !== p && x._id !== p._id && roleOf(x) === want && (x.studentIds || []).some((id) => kids.has(id)));
  if (!other) return null;
  return role === "father" ? { father: p, mother: other } : { father: other, mother: p };
}

/** The record a parent's card is filed under (the father of a pair). */
export const cardOwner = (p, parents, settings) => pairOf(p, parents, settings)?.father || p;

/** Father/mother placeholders and photos for card templates. */
export function pairContext(p, pair) {
  const f = pair?.father || (roleOf(p) === "father" ? p : null);
  const m = pair?.mother || (roleOf(p) === "mother" ? p : null);
  return {
    vars: {
      fatherName: f?.fullName, fatherNameLocal: f?.fullNameLocal, fatherPhone: f?.phone, fatherId: f?.parentId,
      motherName: m?.fullName, motherNameLocal: m?.fullNameLocal, motherPhone: m?.phone, motherId: m?.parentId,
    },
    photoSources: {
      father: f ? { url: f.photoUrl, adj: f.photoAdj } : null,
      mother: m ? { url: m.photoUrl, adj: m.photoAdj } : null,
    },
  };
}
