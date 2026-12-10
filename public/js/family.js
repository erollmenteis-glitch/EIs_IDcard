import { plateLines } from "./vehicles.js";
// Two parents per parent card.
//
// Settings → "Parents per card" = 2 (value "pair", the default) puts two parents
// on one card:
//  1. A parent's "Share card with" (cardPartner) picks the partner by hand.
//     "__none" means the parent always gets their own card.
//  2. Otherwise parents are paired automatically among parents who share a
//     child: father with mother first, then the others two by two
//     (father, mother, then by relationship and ID).
// The first parent of a pair (the father when there is one) owns the card:
// the card is filed under that record and its ID is in the QR code.

const FATHER = /^(father|dad|daddy|papa|ឪពុក|ពុក|បិតា)$/i;
const MOTHER = /^(mother|mom|mum|mommy|mama|ម្ដាយ|ម្តាយ|ម៉ែ|មាតា)$/i;

export function roleOf(p) {
  const r = String(p?.relationship ?? "").trim();
  return FATHER.test(r) ? "father" : MOTHER.test(r) ? "mother" : "";
}
const rank = (p) => ({ father: 0, mother: 1 }[roleOf(p)] ?? 2);
const order = (a, b) => rank(a) - rank(b) || String(a._id).localeCompare(String(b._id));
const shareChild = (a, b) => (a.studentIds || []).some((id) => (b.studentIds || []).includes(id));

function make(a, b) {
  const [first, second] = [a, b].sort(order);
  return {
    first, second,
    father: [first, second].find((p) => roleOf(p) === "father") || null,
    mother: [first, second].find((p) => roleOf(p) === "mother") || null,
  };
}

/** { first, second, father, mother } when this parent shares a card, otherwise null. */
export function pairOf(p, parents, settings) {
  if (!p || settings?.parentCardMode === "single") return null;
  // 1. chosen by hand
  if (p.cardPartner === "__none") return null;
  if (p.cardPartner) {
    const other = parents.find((x) => x._id === p.cardPartner);
    if (other && other._id !== p._id && (!other.cardPartner || other.cardPartner === p._id)) return make(p, other);
  }
  // 2. automatic, among parents without a manual choice
  const auto = (x) => !x.cardPartner || !parents.some((y) => y._id === x.cardPartner && y._id !== x._id);
  if (!auto(p) || !(p.studentIds || []).length) return null;
  // Everyone connected to p through shared children.
  const group = [p];
  for (let i = 0; i < group.length; i++) {
    for (const x of parents) if (!group.includes(x) && auto(x) && x.cardPartner !== "__none" && shareChild(group[i], x)) group.push(x);
  }
  if (group.length < 2) return null;
  // Father + mother pairs first (when they share a child), then the rest in order.
  const left = [...group].sort(order);
  const pairs = [];
  for (const f of left.filter((x) => roleOf(x) === "father")) {
    const m = left.find((x) => roleOf(x) === "mother" && !pairs.flat().includes(x) && shareChild(f, x));
    if (m) pairs.push([f, m]);
  }
  const rest = left.filter((x) => !pairs.flat().includes(x));
  for (let i = 0; i + 1 < rest.length; i += 2) pairs.push([rest[i], rest[i + 1]]);
  const mine = pairs.find((pr) => pr.includes(p));
  return mine ? make(mine[0], mine[1]) : null;
}

/** The record a parent's card is filed under (the first parent of a pair). */
export const cardOwner = (p, parents, settings) => pairOf(p, parents, settings)?.first || p;

/** Placeholders and photos for card templates: parent1/parent2 and father/mother. */
export function pairContext(p, pair) {
  const one = pair?.first || p, two = pair?.second || null;
  const f = pair ? pair.father : roleOf(p) === "father" ? p : null;
  const m = pair ? pair.mother : roleOf(p) === "mother" ? p : null;
  const vars = {};
  for (const [k, r] of [["father", f], ["mother", m], ["parent1", one], ["parent2", two]]) {
    Object.assign(vars, {
      [`${k}Name`]: r?.fullName, [`${k}NameLocal`]: r?.fullNameLocal, [`${k}Phone`]: r?.phone, [`${k}Id`]: r?.parentId,
    });
  }
  vars.parent1Relation = one?.relationship;
  vars.parent2Relation = two?.relationship;
  const tr = (r) => plateLines(r).join(" • ");
  vars.parent1Transport = tr(one);
  vars.parent2Transport = tr(two);
  const all = [...new Set([one, two].flatMap((r) => plateLines(r)))];
  vars.vehicles = all.join(" • ");
  vars.plates = all.join("\n");
  const src = (r) => (r ? { url: r.photoUrl, adj: r.photoAdj } : null);
  return { vars, photoSources: { father: src(f), mother: src(m), parent1: src(one), parent2: src(two) } };
}
