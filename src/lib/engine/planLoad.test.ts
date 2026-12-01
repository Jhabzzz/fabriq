import { describe, it, expect } from "vitest";
import { planLoad, findConflicts, effective, LoadItem } from "./planLoad";
import { GARMENTS, GarmentType, Color, TEMP_ORDER, DRY_ORDER } from "./garments";

const item = (id: string, type: LoadItem["type"], color: LoadItem["color"], extra: Partial<LoadItem> = {}): LoadItem => ({ id, type, color, ...extra });
const together = (plan: ReturnType<typeof planLoad>, a: string, b: string) => plan.groups.some(g => g.itemIds.includes(a) && g.itemIds.includes(b));
const groupOf = (plan: ReturnType<typeof planLoad>, id: string) => plan.groups.find(g => g.itemIds.includes(id))!;

describe("the product-vision pile", () => {
  // Two graphic tees, a black hoodie, new jeans, gym clothes, white socks, a towel.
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
  it("keeps the new jeans away from the whites and the printed tee", () => {
    expect(together(plan, "jeans", "teeW")).toBe(false);
    expect(together(plan, "jeans", "socks")).toBe(false);
    expect(together(plan, "jeans", "teeB")).toBe(false);
  });
  it("keeps the towel away from lint magnets", () => {
    expect(together(plan, "towel", "hoodie")).toBe(false);
    expect(together(plan, "towel", "gym")).toBe(false);
  });
  it("washes the darks cold, on a gentle cycle, and hangs the print and gym clothes", () => {
    const darks = groupOf(plan, "hoodie");
    expect(darks.itemIds).toEqual(expect.arrayContaining(["teeB", "hoodie", "gym"]));
    expect(darks.temp).toBe("cold");
    expect(darks.cycle).toBe("delicate");
    expect(darks.dryer.hangItemIds).toEqual(expect.arrayContaining(["teeB", "gym"]));
    expect(darks.noSoftener).toBe(true);
  });
  it("caps the whites at cold because of the printed tee, and says so", () => {
    const whites = groupOf(plan, "teeW");
    expect(whites.temp).toBe("cold");
    expect(whites.warnings.join(" ")).toMatch(/cold/);
  });
  it("makes three loads: whites, darks, and the new jeans on their own", () => {
    expect(plan.groups).toHaveLength(3);
    expect(groupOf(plan, "jeans").itemIds).toEqual(["jeans"]);
  });
  it("marks every setting as an estimate until labels are scanned", () => {
    expect(plan.groups.every(g => g.confidence === "estimated")).toBe(true);
  });
});

describe("knowledge base §09 validation tests", () => {
  it("never gives a dry-clean-only item a machine wash", () => {
    const plan = planLoad([item("x", "woolSweater", "dark", { label: { dryCleanOnly: true } }), item("t", "tee", "dark")]);
    expect(plan.groups.flatMap(g => g.itemIds)).not.toContain("x");
    expect(plan.excluded[0].reason).toMatch(/dry clean/);
  });
  it("a do-not-tumble label blocks every tumble mode", () => {
    const g = planLoad([item("t", "towel", "white", { label: { maxDry: "hang" } })]).groups[0];
    expect(g.dryer.setting).toBeNull();
    expect(g.dryer.dryerItemIds).toEqual([]);
    expect(g.dryer.hangItemIds).toEqual(["t"]);
  });
  it("new red plus white splits the load", () => {
    const plan = planLoad([item("r", "hoodie", "bright", { isNew: true }), item("w", "tee", "white")]);
    expect(plan.groups).toHaveLength(2);
  });
  it("a cold (30°C) label max blocks warm (40°C)", () => {
    const g = planLoad([item("s", "sheets", "white", { label: { maxTemp: "cold" } })]).groups[0];
    expect(g.temp).toBe("cold");
  });
  it("never invents a pod count or a millilitre dose", () => {
    const big = Array.from({ length: 6 }, (_, n) => item(`j${n}`, "jeans", "denim", { heavySoil: true }));
    const g = planLoad(big).groups[0];
    expect(g.detergent).not.toMatch(/\d+\s*(pod|ml|millilit)/i);
    expect(g.detergent).toMatch(/label/);
    expect(g.prep.join(" ")).toMatch(/don't machine-dry/);
  });
  it("never defaults to high dryer heat", () => {
    for (const t of Object.keys(GARMENTS) as GarmentType[]) {
      const g = planLoad([item("x", t, "white")]).groups[0];
      expect(g.dryer.setting).not.toBe("high");
    }
  });
  it("warns that hot needs label permission", () => {
    const g = planLoad([item("t1", "towel", "white"), item("t2", "towel", "white")]).groups[0];
    expect(g.temp).toBe("hot");
    expect(g.warnings.join(" ")).toMatch(/label/);
  });

  // Property test: random piles must satisfy every item's restrictions.
  it("every mixed load satisfies every item's restrictions (500 random piles)", () => {
    const types = Object.keys(GARMENTS) as GarmentType[];
    const colors: Color[] = ["white", "light", "dark", "bright", "denim"];
    let seed = 42;
    const rnd = (n: number) => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed % n; };
    for (let run = 0; run < 500; run++) {
      const pile = Array.from({ length: 1 + rnd(12) }, (_, n) => item(`p${n}`, types[rnd(types.length)], colors[rnd(colors.length)], { isNew: rnd(4) === 0 }));
      const plan = planLoad(pile);
      expect(plan.groups.flatMap(g => g.itemIds).sort()).toEqual(pile.map(p => p.id).sort());
      for (const c of plan.conflicts.filter(c => c.severity === "separate")) expect(together(plan, c.a, c.b)).toBe(false);
      for (const g of plan.groups) {
        for (const id of g.itemIds) {
          const e = effective(pile.find(p => p.id === id)!);
          expect(TEMP_ORDER.indexOf(g.temp)).toBeLessThanOrEqual(TEMP_ORDER.indexOf(e.maxTemp));
          if (g.dryer.dryerItemIds.includes(id)) expect(DRY_ORDER.indexOf(g.dryer.setting!)).toBeLessThanOrEqual(DRY_ORDER.indexOf(e.maxDry));
        }
      }
    }
  });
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

describe("temperatures and drying", () => {
  it("white towels alone go hot (if labels allow) with medium dryer and no softener", () => {
    const g = planLoad([item("t1", "towel", "white"), item("t2", "towel", "white")]).groups[0];
    expect(g).toMatchObject({ temp: "hot", title: "Towels", noSoftener: true });
    expect(g.dryer.setting).toBe("medium");
  });
  it("white cotton tees go warm, dark ones cold", () => {
    expect(planLoad([item("w", "tee", "white")]).groups[0].temp).toBe("warm");
    expect(planLoad([item("d", "tee", "dark")]).groups[0].temp).toBe("cold");
  });
  it("white socks and sheets top out at warm", () => {
    expect(planLoad([item("s", "socks", "white"), item("b", "sheets", "white")]).groups[0].temp).toBe("warm");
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
  it("a bra can ride with jeans in a mesh bag, on a delicate cycle, and both hang to dry", () => {
    const plan = planLoad([item("j", "jeans", "denim"), item("b", "bra", "dark")]);
    expect(plan.groups).toHaveLength(1);
    const g = plan.groups[0];
    expect(g.cycle).toBe("delicate");
    expect(g.prep.join(" ")).toMatch(/Mesh bag/);
    expect(g.dryer.hangItemIds).toEqual(["j", "b"]);
    expect(g.dryer.setting).toBeNull();
  });
});

describe("load size", () => {
  it("splits an overstuffed pile into more loads", () => {
    const sheets = Array.from({ length: 8 }, (_, n) => item(`s${n}`, "sheets", "white"));
    const plan = planLoad(sheets);
    expect(plan.groups.length).toBe(2);
    expect(plan.groups.every(g => g.itemIds.length <= 6)).toBe(true);
  });
});
