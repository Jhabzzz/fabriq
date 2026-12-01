// FABRIQ care-rules dataset.
// Each profile describes how a typical garment of that type should be treated.
// The garment's own care label always overrides these defaults (see CareLabel).

export type Temp = "cold" | "warm" | "hot";
export type Cycle = "normal" | "permPress" | "delicate" | "handWash";
export type Dry = "hang" | "flat" | "low" | "medium" | "high";
export type Color = "white" | "light" | "dark" | "bright" | "denim";
export type Lint = "sheds" | "attracts" | "neutral";

export const TEMP_ORDER: Temp[] = ["cold", "warm", "hot"];
export const CYCLE_ORDER: Cycle[] = ["normal", "permPress", "delicate", "handWash"];
export const DRY_ORDER: Dry[] = ["flat", "hang", "low", "medium", "high"];

export interface GarmentProfile {
  label: string;
  /** Lower-case name used inside sentences. */
  short: string;
  fabric: string;
  /** Warmest water this garment type can normally take. */
  maxTemp: Temp;
  /** Temperature that cleans it best when nothing else limits it. */
  preferredTemp: Temp;
  /** Whites of this type benefit from warmer water (keeps them from greying). */
  whitesGoWarmer: boolean;
  cycle: Cycle;
  /** Hottest drying method that's safe. "hang"/"flat" mean no dryer. */
  maxDry: Dry;
  lint: Lint;
  /** Heavy/abrasive items (zips, rivets, thick weave) that rough up delicates. */
  abrasive: boolean;
  insideOut: boolean;
  /** Screen, puff, vinyl or heat-transfer print: no high heat, no abrasive load-mates. */
  print: boolean;
  meshBag: boolean;
  noSoftener: boolean;
  /** Rough share of a standard washer drum, in "units". ~24 units = full load. */
  weight: number;
  notes: string[];
}

export const GARMENTS = {
  tee: {
    short: "tee", label: "T-shirt", fabric: "Cotton jersey", maxTemp: "warm", preferredTemp: "cold",
    whitesGoWarmer: true, cycle: "normal", maxDry: "low", lint: "neutral",
    abrasive: false, insideOut: false, print: false, meshBag: false, noSoftener: false, weight: 1,
    notes: ["Cotton shrinks with heat, so cold water and low dryer heat keep the fit."],
  },
  graphicTee: {
    short: "graphic tee", label: "Graphic / branded tee", fabric: "Cotton with print", maxTemp: "cold", preferredTemp: "cold",
    whitesGoWarmer: false, cycle: "delicate", maxDry: "hang", lint: "neutral",
    abrasive: false, insideOut: true, print: true, meshBag: false, noSoftener: false, weight: 1,
    notes: ["Heat and rubbing crack screen prints. Inside out means the print touches nothing."],
  },
  hoodie: {
    short: "hoodie", label: "Hoodie", fabric: "Cotton/poly fleece", maxTemp: "cold", preferredTemp: "cold",
    whitesGoWarmer: false, cycle: "normal", maxDry: "low", lint: "attracts",
    abrasive: false, insideOut: true, print: false, meshBag: false, noSoftener: false, weight: 3,
    notes: ["Fleece grabs lint and pills from friction. Inside out and low heat keep it soft."],
  },
  sweatpants: {
    short: "sweatpants", label: "Sweatpants", fabric: "Cotton/poly fleece", maxTemp: "cold", preferredTemp: "cold",
    whitesGoWarmer: false, cycle: "normal", maxDry: "low", lint: "attracts",
    abrasive: false, insideOut: true, print: false, meshBag: false, noSoftener: false, weight: 2,
    notes: ["Same as hoodies: fleece attracts lint and pills on high heat."],
  },
  jeans: {
    short: "jeans", label: "Jeans", fabric: "Cotton denim", maxTemp: "cold", preferredTemp: "cold",
    whitesGoWarmer: false, cycle: "normal", maxDry: "hang", lint: "neutral",
    abrasive: true, insideOut: true, print: false, meshBag: false, noSoftener: false, weight: 3,
    notes: ["Indigo fades and bleeds from heat and friction, so hang denim to dry. Zips and rivets are rough on prints and delicates."],
  },
  activewear: {
    short: "gym clothes", label: "Gym / activewear", fabric: "Polyester & spandex", maxTemp: "cold", preferredTemp: "cold",
    whitesGoWarmer: false, cycle: "permPress", maxDry: "hang", lint: "attracts",
    abrasive: false, insideOut: true, print: false, meshBag: false, noSoftener: true, weight: 1,
    notes: ["Heat breaks down spandex, so air dry. Softener coats the fibres so they stop wicking and start holding odour."],
  },
  towel: {
    short: "towel", label: "Towel", fabric: "Cotton terry", maxTemp: "hot", preferredTemp: "warm",
    whitesGoWarmer: true, cycle: "normal", maxDry: "medium", lint: "sheds",
    abrasive: false, insideOut: false, print: false, meshBag: false, noSoftener: true, weight: 3,
    notes: ["Towels shed lint and need warmer water to clean properly, but only as hot as the label allows. Softener makes them less absorbent."],
  },
  sheets: {
    short: "sheets", label: "Bed sheets", fabric: "Cotton or cotton blend", maxTemp: "warm", preferredTemp: "warm",
    whitesGoWarmer: true, cycle: "normal", maxDry: "low", lint: "neutral",
    abrasive: false, insideOut: false, print: false, meshBag: false, noSoftener: false, weight: 4,
    notes: ["Warm water clears body oil. High heat wears sheets thin."],
  },
  socks: {
    short: "socks", label: "Socks", fabric: "Cotton blend", maxTemp: "warm", preferredTemp: "warm",
    whitesGoWarmer: true, cycle: "normal", maxDry: "low", lint: "neutral",
    abrasive: false, insideOut: true, print: false, meshBag: false, noSoftener: false, weight: 0.5,
    notes: ["Socks need real cleaning. Elastic lasts longer below high heat."],
  },
  underwear: {
    short: "underwear", label: "Underwear", fabric: "Cotton blend", maxTemp: "warm", preferredTemp: "warm",
    whitesGoWarmer: true, cycle: "normal", maxDry: "low", lint: "neutral",
    abrasive: false, insideOut: false, print: false, meshBag: false, noSoftener: false, weight: 0.5,
    notes: ["Warmer water for hygiene. Medium heat protects the elastic."],
  },
  bra: {
    short: "bra", label: "Bra", fabric: "Nylon & elastane", maxTemp: "cold", preferredTemp: "cold",
    whitesGoWarmer: false, cycle: "delicate", maxDry: "hang", lint: "neutral",
    abrasive: false, insideOut: false, print: false, meshBag: true, noSoftener: false, weight: 0.5,
    notes: ["Fasten the hooks and use a mesh bag. Dryer heat destroys elastic and warps cups."],
  },
  dressShirt: {
    short: "button-up", label: "Button-up shirt", fabric: "Cotton or cotton/poly", maxTemp: "warm", preferredTemp: "cold",
    whitesGoWarmer: true, cycle: "permPress", maxDry: "hang", lint: "neutral",
    abrasive: false, insideOut: false, print: false, meshBag: false, noSoftener: false, weight: 1,
    notes: ["Perm Press has a cool rinse and slow spin to cut wrinkles. Hang it while it's slightly damp."],
  },
  woolSweater: {
    short: "wool sweater", label: "Wool sweater", fabric: "Wool / cashmere", maxTemp: "cold", preferredTemp: "cold",
    whitesGoWarmer: false, cycle: "handWash", maxDry: "flat", lint: "attracts",
    abrasive: false, insideOut: true, print: false, meshBag: false, noSoftener: false, weight: 2,
    notes: ["Heat plus agitation felts wool, and the shrink is permanent. Lay it flat to dry."],
  },
  knitSweater: {
    short: "knit sweater", label: "Acrylic / cotton knit", fabric: "Acrylic or cotton knit", maxTemp: "cold", preferredTemp: "cold",
    whitesGoWarmer: false, cycle: "delicate", maxDry: "flat", lint: "attracts",
    abrasive: false, insideOut: true, print: false, meshBag: false, noSoftener: false, weight: 2,
    notes: ["Knits stretch when hung wet. Dry flat to keep the shape."],
  },
} satisfies Record<string, GarmentProfile>;

export type GarmentType = keyof typeof GARMENTS;

export const COLOR_LABELS: Record<Color, string> = {
  white: "White", light: "Light", dark: "Dark", bright: "Bright", denim: "Denim",
};

/** Rough water temperatures behind the machine labels (§06). Machines aren't standardised. */
export const TEMP_RANGE: Record<Temp, string> = {
  cold: "about 20–30°C / 68–86°F",
  warm: "about 40°C / 104°F",
  hot: "about 50–60°C / 122–140°F",
};
