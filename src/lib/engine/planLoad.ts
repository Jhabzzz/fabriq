import {
  GARMENTS, GarmentType, Color, Temp, Cycle, Dry,
  TEMP_ORDER, CYCLE_ORDER, DRY_ORDER, COLOR_LABELS,
} from "./garments";

/** What the user tells us about one piece of clothing. */
export interface LoadItem {
  id: string;
  type: GarmentType;
  color: Color;
  isNew?: boolean;
  heavySoil?: boolean;
  /** Anything read off the garment's own care label. Always wins over defaults. */
  label?: { maxTemp?: Temp; maxDry?: Dry; handWashOnly?: boolean; dryCleanOnly?: boolean };
}

export type Severity = "separate" | "caution";
export type ConflictKind = "dye" | "lint" | "abrasion" | "handWash" | "temperature";

export interface Conflict {
  kind: ConflictKind;
  severity: Severity;
  a: string;
  b: string;
  message: string;
}

export interface Reason { setting: string; why: string }

export interface WashGroup {
  id: string;
  title: string;
  itemIds: string[];
  temp: Temp;
  cycle: Cycle;
  spin: "Low" | "Medium" | "High";
  loadSize: "Small" | "Medium" | "Large";
  detergent: string;
  noSoftener: boolean;
  prep: string[];
  dryer: { setting: Exclude<Dry, "hang" | "flat"> | null; dryerItemIds: string[]; hangItemIds: string[]; flatItemIds: string[] };
  warnings: string[];
  reasons: Reason[];
  /** Every setting is an estimate from garment type until a care label is scanned (§09). */
  confidence: "estimated" | "label";
}

export interface LoadPlan {
  groups: WashGroup[];
  conflicts: Conflict[];
  excluded: { itemId: string; reason: string }[];
}

/** Units that fit a standard ~3.5–4.5 cu ft washer filled about three-quarters. */
export const DRUM_CAPACITY = 24;

const BLEEDERS: Color[] = ["dark", "bright", "denim"];
const RECEIVERS: Color[] = ["white", "light"];

export interface Effective {
  item: LoadItem;
  name: string;
  maxTemp: Temp;
  preferredTemp: Temp;
  cycle: Cycle;
  maxDry: Dry;
}

const idx = <T,>(order: T[], v: T) => order.indexOf(v);
const minOf = <T,>(order: T[], vals: T[]) => vals.reduce((m, v) => (idx(order, v) < idx(order, m) ? v : m));
const maxOf = <T,>(order: T[], vals: T[]) => vals.reduce((m, v) => (idx(order, v) > idx(order, m) ? v : m));

export function describe(item: LoadItem): string {
  const g = GARMENTS[item.type];
  const color = item.color === "denim" && item.type === "jeans" ? "" : `${COLOR_LABELS[item.color].toLowerCase()} `;
  return `${item.isNew ? "new " : ""}${color}${g.short}`;
}

/** The limits one garment brings to a load, after its care label and colour are applied. */
export function effective(item: LoadItem): Effective {
  const g = GARMENTS[item.type];
  let maxTemp: Temp = g.maxTemp;
  let maxDry: Dry = g.maxDry;
  let cycle: Cycle = g.cycle;
  if (item.label?.maxTemp) maxTemp = minOf(TEMP_ORDER, [maxTemp, item.label.maxTemp]);
  if (item.label?.maxDry) maxDry = minOf(DRY_ORDER, [maxDry, item.label.maxDry]);
  if (item.label?.handWashOnly) cycle = "handWash";
  // Bright and dark colours always stay cold so dye stays put. Whites of hardy types go warmer.
  let preferred: Temp = g.preferredTemp;
  // Hardy whites (towels, sheets, socks) go as hot as they can take; cotton tees go warm.
  if (item.color === "white" && g.whitesGoWarmer) preferred = maxTemp;
  if (BLEEDERS.includes(item.color)) maxTemp = minOf(TEMP_ORDER, [maxTemp, g.maxTemp === "hot" ? "warm" : "cold"]);
  if (item.isNew && BLEEDERS.includes(item.color)) maxTemp = "cold";
  preferred = minOf(TEMP_ORDER, [preferred, maxTemp]);
  return { item, name: describe(item), maxTemp, preferredTemp: preferred, cycle, maxDry };
}

/** Every pairwise problem in the pile, before grouping. */
export function findConflicts(items: LoadItem[]): Conflict[] {
  const eff = items.map(effective);
  const out: Conflict[] = [];
  for (let i = 0; i < eff.length; i++) {
    for (let j = i + 1; j < eff.length; j++) {
      for (const [x, y] of [[eff[i], eff[j]], [eff[j], eff[i]]] as const) {
        const c = pairConflict(x, y);
        if (c && !out.some(o => o.kind === c.kind && ((o.a === c.a && o.b === c.b) || (o.a === c.b && o.b === c.a)))) out.push(c);
      }
    }
  }
  return out;
}

function pairConflict(x: Effective, y: Effective): Conflict | null {
  const gx = GARMENTS[x.item.type], gy = GARMENTS[y.item.type];
  const a = x.item.id, b = y.item.id;

  if (x.cycle === "handWash" && y.cycle !== "handWash")
    return { kind: "handWash", severity: "separate", a, b, message: `Your ${x.name} needs hand washing, so it can't go in the machine with the ${y.name}.` };

  if (BLEEDERS.includes(x.item.color) && RECEIVERS.includes(y.item.color)) {
    const hard = y.item.color === "white" || x.item.isNew || x.item.color === "bright";
    return {
      kind: "dye", severity: hard ? "separate" : "caution", a, b,
      message: hard
        ? `Your ${x.name} may transfer dye onto the ${y.name}.`
        : `The ${x.name} could dull the ${y.name} slightly. Cold water and a colour-catcher sheet help if you wash them together.`,
    };
  }

  if (gx.lint === "sheds" && gy.lint === "attracts")
    return { kind: "lint", severity: "separate", a, b, message: `The ${x.name} sheds lint that sticks to the ${y.name}.` };

  if (gx.abrasive && gy.print)
    return { kind: "abrasion", severity: "separate", a, b, message: `The ${x.name}'s heavy fabric and rivets can scuff and crack the print on the ${y.name}.` };

  if (gx.abrasive && (y.cycle === "delicate" || gy.meshBag))
    return {
      kind: "abrasion", severity: gy.meshBag ? "caution" : "separate", a, b,
      message: gy.meshBag
        ? `Zips and rivets on the ${x.name} can snag the ${y.name}. Keep it in a mesh bag.`
        : `The ${x.name} is rough on the ${y.name}, which needs a gentle cycle.`,
    };

  if (x.preferredTemp === "hot" && y.maxTemp === "cold")
    return { kind: "temperature", severity: "caution", a, b, message: `The ${x.name} would get cleaner in hot water, but the ${y.name} needs cold, so this load runs cold.` };

  return null;
}

/** Plan a whole mixed pile: which things go together, and how to wash and dry each group. */
export function planLoad(items: LoadItem[]): LoadPlan {
  const excluded = items.filter(i => i.label?.dryCleanOnly).map(i => ({ itemId: i.id, reason: `The label says dry clean only. Take your ${describe(i)} to a cleaner.` }));
  const washable = items.filter(i => !i.label?.dryCleanOnly);
  const conflicts = findConflicts(washable);
  const blocks = (p: string, q: string) => conflicts.some(c => c.severity === "separate" && ((c.a === p && c.b === q) || (c.a === q && c.b === p)));

  // Greedy grouping: strictest items first so they anchor their own groups.
  const order = [...washable].sort((p, q) => {
    const s = (i: LoadItem) => idx(CYCLE_ORDER, effective(i).cycle) * 10 + (BLEEDERS.includes(i.color) ? 0 : 1);
    return s(q) - s(p);
  });
  const buckets: LoadItem[][] = [];
  for (const item of order) {
    const w = GARMENTS[item.type].weight;
    const home = buckets.find(bk =>
      !bk.some(o => blocks(o.id, item.id)) &&
      bk.reduce((t, o) => t + GARMENTS[o.type].weight, 0) + w <= DRUM_CAPACITY);
    if (home) home.push(item); else buckets.push([item]);
  }
  // Keep the user's original order inside each group.
  const pos = new Map(items.map((i, n) => [i.id, n]));
  buckets.forEach(bk => bk.sort((p, q) => pos.get(p.id)! - pos.get(q.id)!));
  buckets.sort((p, q) => pos.get(p[0].id)! - pos.get(q[0].id)!);

  const groups = buckets.map((bk, n) => buildGroup(bk, n, conflicts));
  return { groups, conflicts, excluded };
}

function groupTitle(items: LoadItem[], cycle: Cycle): string {
  if (cycle === "handWash") return "Hand wash";
  if (items.length === 1) return `${describe(items[0])[0].toUpperCase()}${describe(items[0]).slice(1)} on its own`;
  const types = new Set(items.map(i => i.type));
  if ([...types].every(t => t === "towel")) return "Towels";
  if ([...types].every(t => t === "towel" || t === "sheets")) return "Towels & bedding";
  const colors = new Set(items.map(i => i.color));
  if ([...colors].every(c => c === "white")) return "Whites";
  if ([...colors].every(c => RECEIVERS.includes(c))) return "Lights";
  if ([...colors].every(c => BLEEDERS.includes(c))) return "Darks & colours";
  if (items.every(i => GARMENTS[i.type].cycle === "delicate")) return "Delicates";
  return "Mixed colours";
}

function buildGroup(items: LoadItem[], n: number, conflicts: Conflict[]): WashGroup {
  const eff = items.map(effective);
  const ids = items.map(i => i.id);
  const reasons: Reason[] = [];
  const g = (i: LoadItem) => GARMENTS[i.type];

  const cap = minOf(TEMP_ORDER, eff.map(e => e.maxTemp));
  const want = maxOf(TEMP_ORDER, eff.map(e => e.preferredTemp));
  const temp = minOf(TEMP_ORDER, [cap, want]);
  const limiter = eff.find(e => e.maxTemp === cap)!;
  reasons.push({
    setting: `${cap === temp && temp !== want ? "Capped at " : ""}${temp} water`,
    why: temp === "cold"
      ? (limiter.maxTemp === "cold" && items.length > 1 ? `The ${limiter.name} needs cold water, so the whole load stays cold. Modern detergent cleans well in cold.` : "Cold water stops dye from running and fabric from shrinking. Modern detergent cleans well in cold.")
      : temp === "warm" ? "Warm water cleans better without the shrink and fade risk of hot."
      : "Hot water gets white cotton and towels properly clean and stops whites going grey.",
  });

  const cycle = maxOf(CYCLE_ORDER, eff.map(e => e.cycle));
  const spin = cycle === "normal" ? "High" : cycle === "permPress" ? "Medium" : "Low";
  if (cycle !== "normal") {
    const who = eff.find(e => e.cycle === cycle)!;
    reasons.push({ setting: `${cycleName(cycle)} cycle, ${spin.toLowerCase()} spin`, why: `The ${who.name} needs gentler handling. ${g(who.item).notes[0]}` });
  }

  const weight = items.reduce((t, i) => t + g(i).weight, 0);
  const loadSize = weight <= 8 ? "Small" : weight <= 16 ? "Medium" : "Large";
  const heavy = items.some(i => i.heavySoil);
  const detergent = cycle === "handWash"
    ? "A wool or delicate detergent, dosed as its label says for hand washing"
    : `Dose from your detergent's label for a ${loadSize.toLowerCase()}${heavy ? ", heavily soiled" : ""} load`;
  reasons.push({ setting: "Detergent amount", why: "The right dose depends on the product, your machine and your water, so the chart on the bottle is the only accurate number. More soap doesn't clean better: it leaves residue that makes clothes stiff and dull. If you use pods, put them in the drum before the clothes." });

  const noSoftener = items.some(i => g(i).noSoftener);
  if (noSoftener) reasons.push({ setting: "No fabric softener", why: "Softener coats towels and activewear, so they stop absorbing and wicking." });

  const prep: string[] = ["Empty pockets"];
  const inside = items.filter(i => g(i).insideOut || BLEEDERS.includes(i.color));
  if (inside.length) prep.push(`Turn inside out: ${uniq(inside.map(describe)).join(", ")}`);
  const mesh = items.filter(i => g(i).meshBag);
  if (mesh.length) prep.push(`Mesh bag, hooks fastened: ${uniq(mesh.map(describe)).join(", ")}`);
  if (items.some(i => g(i).abrasive)) prep.push("Zip zippers and button buttons");
  if (heavy) prep.push("Pre-treat stains, and don't machine-dry anything until the stain is gone");

  const dryerEff = eff.filter(e => !["hang", "flat"].includes(e.maxDry));
  const setting = dryerEff.length ? (minOf(DRY_ORDER, dryerEff.map(e => e.maxDry)) as WashGroup["dryer"]["setting"]) : null;
  const dryer = {
    setting,
    dryerItemIds: dryerEff.map(e => e.item.id),
    hangItemIds: eff.filter(e => e.maxDry === "hang").map(e => e.item.id),
    flatItemIds: eff.filter(e => e.maxDry === "flat").map(e => e.item.id),
  };
  if (setting) {
    const lim = dryerEff.find(e => e.maxDry === setting)!;
    const hotter = dryerEff.some(e => idx(DRY_ORDER, e.maxDry) > idx(DRY_ORDER, setting));
    reasons.push({ setting: `Dryer on ${setting}, only if every label allows tumble drying`, why: `${hotter ? `The ${lim.name} sets the limit, so thicker items may need an extra 10–15 minutes. ` : ""}High heat is the main cause of shrinking, saggy elastic and cracked prints. A "do not tumble dry" symbol means no dryer at all, not even air fluff.` });
  }
  if (dryer.hangItemIds.length || dryer.flatItemIds.length)
    reasons.push({ setting: "Keep some items out of the dryer", why: "Elastic, wool and knits get damaged by dryer heat. Hang them, or lay knits flat so they keep their shape." });

  const inGroup = conflicts.filter(c => c.severity === "caution" && ids.includes(c.a) && ids.includes(c.b));
  const warnings = inGroup.filter(c => c.kind !== "temperature").map(c => c.message);
  const tempC = inGroup.filter(c => c.kind === "temperature");
  if (tempC.length) {
    const name = (id: string) => eff.find(e => e.item.id === id)!.name;
    const hot = uniq(tempC.map(c => name(c.a))), cold = uniq(tempC.map(c => name(c.b)));
    warnings.push(`The ${list(hot)} would get cleaner in hot water, but the ${list(cold)} ${cold.length > 1 ? "need" : "needs"} cold, so this load runs cold. For a deeper clean, wash the ${list(hot)} separately.`);
  }
  if (temp === "hot") warnings.push("Only use hot if every care label in this load allows it. Otherwise use warm.");
  if (weight > DRUM_CAPACITY * 0.9) warnings.push("This drum is nearly full. Clothes need room to move to get clean.");

  return { id: `g${n + 1}`, title: groupTitle(items, cycle), itemIds: ids, temp, cycle, spin, loadSize, detergent, noSoftener, prep, dryer, warnings, reasons, confidence: items.every(i => i.label) ? "label" : "estimated" };
}

export function cycleName(c: Cycle): string {
  return { normal: "Normal", permPress: "Perm Press", delicate: "Delicate", handWash: "Hand wash" }[c];
}

const uniq = (xs: string[]) => [...new Set(xs)];
const list = (xs: string[]) => xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`;
