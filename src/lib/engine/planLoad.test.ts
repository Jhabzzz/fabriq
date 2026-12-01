import { describe, it, expect } from "vitest";
import { planLoad, findConflicts, LoadItem } from "./planLoad";

const item = (id: string, type: LoadItem["type"], color: LoadItem["color"], extra: Partial<LoadItem> = {}): LoadItem => ({ id, type, color, ...extra });
const together = (plan: ReturnType<typeof planLoad>, a: string, b: string) => plan.groups.some(g => g.itemIds.includes(a) && g.itemIds.includes(b));
const groupOf = (plan: ReturnType<typeof planLoad>, id: string) => plan.groups.find(g => g.itemIds.includes(id))!;

describe("the product-vision pile", () => {
  // Two graphic tees, a black hoodie, jeans, gym clothes, white socks, a towel.
  const pile = [
    item("teeW", "graphicTee", "white"),
    item("teeB", "graphicTee", "dark"),
    item("hoodie", "hoodie", "dark"),
    item("jeans", "jeans", "denim", { isNew: true }),
    item("gym", "activewear", "dark"),
    item("socks", "socks", "white"),
    item("towel", "towel", "white"),
  ];
  const plan = planLoad(pile);

  it("never puts a 'separate' pair in the same group", () => {
    for (const c of plan.conflicts.filter(c => c.severity === "separate")) expect(together(plan, c.a, c.b)).toBe(false);
  });
  it("keeps the new jeans away from the whites", () => {
    expect(together(plan, "jeans", "teeW")).toBe(false);
    expect(together(plan, "jeans", "socks")).toBe(false);
  });
  it("keeps the towel away from lint magnets", () => {
    expect(together(plan, "towel", "hoodie")).toBe(false);
    expect(together(plan, "towel", "gym")).toBe(false);
  });
  it("washes the darks together, cold, with low dryer heat", () => {
    const darks = groupOf(plan, "hoodie");
    expect(darks.itemIds).toEqual(expect.arrayContaining(["teeB", "hoodie", "jeans", "gym"]));
    expect(darks.temp).toBe("cold");
    expect(darks.dryer.setting).toBe("low");
    expect(darks.noSoftener).toBe(true);
  });
  it("caps the whites at cold because of the printed tee, and says so", () => {
    const whites = groupOf(plan, "teeW");
    expect(whites.temp).toBe("cold");
    expect(whites.warnings.join(" ")).toMatch(/cold/);
  });
  it("makes two loads, not seven", () => expect(plan.groups).toHaveLength(2));
});

describe("dye transfer", () => {
  it("a new red tee must not go with a light tee", () => {
    const c = findConflicts([item("r", "tee", "bright", { isNew: true }), item("l", "tee", "light")]);
    expect(c[0]).toMatchObject({ kind: "dye", severity: "separate" });
  });
  it("an old dark tee with a light tee is only a caution, and they can share a load", () => {
    const plan = planLoad([item("d", "tee", "dark"), item("l", "tee", "light")]);
    expect(plan.conflicts[0].severity).toBe("caution");
    expect(plan.groups).toHaveLength(1);
    expect(plan.groups[0].temp).toBe("cold");
  });
  it("white with white has no conflict", () => expect(findConflicts([item("a", "tee", "white"), item("b", "sheets", "white")])).toHaveLength(0));
});

describe("temperatures", () => {
  it("white towels alone go hot with high dryer and no softener", () => {
    const g = planLoad([item("t1", "towel", "white"), item("t2", "towel", "white")]).groups[0];
    expect(g).toMatchObject({ temp: "hot", title: "Towels", noSoftener: true });
    expect(g.dryer.setting).toBe("high");
  });
  it("white cotton tees go warm, dark ones cold", () => {
    expect(planLoad([item("w", "tee", "white")]).groups[0].temp).toBe("warm");
    expect(planLoad([item("d", "tee", "dark")]).groups[0].temp).toBe("cold");
  });
  it("a care label limit beats the default", () => {
    const g = planLoad([item("s", "sheets", "white", { label: { maxTemp: "cold", maxDry: "low" } })]).groups[0];
    expect(g.temp).toBe("cold");
    expect(g.dryer.setting).toBe("low");
  });
});

describe("gentle items", () => {
  it("wool sweaters get their own hand-wash group and dry flat", () => {
    const plan = planLoad([item("w", "woolSweater", "light"), item("t", "tee", "light")]);
    const g = groupOf(plan, "w");
    expect(g.itemIds).toEqual(["w"]);
    expect(g).toMatchObject({ cycle: "handWash", title: "Hand wash" });
    expect(g.dryer.flatItemIds).toEqual(["w"]);
  });
  it("a bra can ride with jeans in a mesh bag, on a delicate cycle, and hangs to dry", () => {
    const plan = planLoad([item("j", "jeans", "denim"), item("b", "bra", "dark")]);
    expect(plan.groups).toHaveLength(1);
    const g = plan.groups[0];
    expect(g.cycle).toBe("delicate");
    expect(g.prep.join(" ")).toMatch(/Mesh bag/);
    expect(g.dryer.hangItemIds).toEqual(["b"]);
    expect(g.dryer.dryerItemIds).toEqual(["j"]);
  });
  it("dry-clean-only items are excluded with a reason", () => {
    const plan = planLoad([item("x", "woolSweater", "dark", { label: { dryCleanOnly: true } })]);
    expect(plan.groups).toHaveLength(0);
    expect(plan.excluded[0].reason).toMatch(/dry clean/);
  });
});

describe("load size and detergent", () => {
  it("splits an overstuffed pile into more loads", () => {
    const sheets = Array.from({ length: 8 }, (_, n) => item(`s${n}`, "sheets", "white"));
    const plan = planLoad(sheets);
    expect(plan.groups.length).toBe(2);
    expect(plan.groups.every(g => g.itemIds.length <= 6)).toBe(true);
  });
  it("uses one pod for a normal load and two for a large, very dirty one", () => {
    expect(planLoad([item("t", "tee", "dark")]).groups[0].detergent).toMatch(/^1 pod/);
    const big = Array.from({ length: 6 }, (_, n) => item(`j${n}`, "jeans", "denim", { heavySoil: true }));
    const g = planLoad(big).groups[0];
    expect(g.loadSize).toBe("Large");
    expect(g.detergent).toMatch(/^2 pods/);
    expect(g.prep).toContain("Pre-treat stains before washing");
  });
});
