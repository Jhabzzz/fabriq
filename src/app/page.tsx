"use client";
import { useMemo, useState } from "react";
import { GARMENTS, GarmentType, Color, COLOR_LABELS, TEMP_RANGE } from "@/lib/engine/garments";
import { planLoad, findConflicts, describe, cycleName, LoadItem, LoadPlan, WashGroup, Conflict } from "@/lib/engine/planLoad";
import { Drum, SWATCH } from "@/components/Drum";
import { Wordmark } from "@/components/Logo";

const COLORS = Object.keys(COLOR_LABELS) as Color[];
// Everyday items first; the rest sit behind "More clothes" so the list stays short.
const COMMON: GarmentType[] = ["tee", "graphicTee", "hoodie", "sweatpants", "jeans", "activewear", "towel", "socks"];
const MORE = (Object.keys(GARMENTS) as GarmentType[]).filter(t => !COMMON.includes(t));
const SAMPLE: Omit<LoadItem, "id">[] = [
  { type: "graphicTee", color: "white" }, { type: "graphicTee", color: "dark" }, { type: "hoodie", color: "dark" },
  { type: "jeans", color: "denim", isNew: true }, { type: "activewear", color: "dark" }, { type: "socks", color: "white" }, { type: "towel", color: "white" },
];
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);

export default function Home() {
  const [items, setItems] = useState<LoadItem[]>([]);
  const [showMore, setShowMore] = useState(false);
  const [isNew, setIsNew] = useState(false);
  const [plan, setPlan] = useState<LoadPlan | null>(null);
  const [spinning, setSpinning] = useState(false);
  const [seq, setSeq] = useState(1);

  const conflicts = useMemo(() => findConflicts(items), [items]);
  const flagged = useMemo(() => new Set(conflicts.filter(c => c.severity === "separate").flatMap(c => [c.a, c.b])), [conflicts]);
  const byId = useMemo(() => new Map(items.map(i => [i.id, i])), [items]);

  const change = (next: LoadItem[]) => { setItems(next); setPlan(null); };
  const add = (type: GarmentType, color: Color) => { change([...items, { id: `i${seq}`, type, color, isNew: isNew || undefined }]); setSeq(seq + 1); };
  const remove = (id: string) => change(items.filter(i => i.id !== id));
  const loadSample = () => { change(SAMPLE.map((s, n) => ({ ...s, id: `s${seq + n}` }))); setSeq(seq + SAMPLE.length); };
  const analyze = () => {
    const reduce = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setSpinning(true);
    setTimeout(() => { setPlan(planLoad(items)); setSpinning(false); document.getElementById("plan")?.scrollIntoView({ behavior: reduce ? "auto" : "smooth" }); }, reduce ? 0 : 1100);
  };

  return (
    <main className="min-h-dvh pb-20 lg:pb-0">
      <header className="mx-auto flex max-w-[1240px] items-center justify-between px-[max(5vw,16px)] py-5">
        <Wordmark />
        <span className="text-sm text-soft">Smart Load Planner · preview</span>
      </header>

      <section className="mx-auto grid max-w-[1240px] gap-10 px-[max(5vw,16px)] pb-12 pt-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div>
          <h1 className="text-[clamp(36px,5vw,54px)] font-extrabold leading-[1.04] tracking-tight text-balance">Care for what you wear.</h1>
          <p className="mt-3 max-w-[56ch] text-[17px] text-soft">Add everything in your pile. FABRIQ works out what can share a machine, what needs its own load, and the exact settings for each, with the reason behind every one.</p>

          <div className="mt-7">
            <p className="mb-1 text-sm font-semibold text-soft">Tap a colour to add that item</p>
            <label className="mb-3 inline-flex min-h-11 cursor-pointer items-center gap-2 text-[15px] font-semibold">
              <input type="checkbox" checked={isNew} onChange={e => setIsNew(e.target.checked)} className="h-5 w-5 accent-[var(--sage-deep)]" />
              Brand new (first few washes)
            </label>
            <ul className="grid gap-2 sm:grid-cols-2">
              {[...COMMON, ...(showMore ? MORE : [])].map(t => (
                <li key={t} className="flex items-center justify-between gap-2 rounded-xl border-[1.5px] border-line bg-paper py-1.5 pl-3 pr-1.5">
                  <span className="min-w-0 text-[15px] font-semibold leading-tight">{GARMENTS[t].label}</span>
                  <span className="flex shrink-0">
                    {COLORS.map(c => (
                      <button key={c} onClick={() => add(t, c)} aria-label={`Add ${COLOR_LABELS[c].toLowerCase()} ${GARMENTS[t].short}`} title={COLOR_LABELS[c]}
                        className="grid h-10 w-9 place-items-center rounded-full transition hover:bg-cream active:scale-90">
                        <span className="h-6 w-6 rounded-full border-2" style={{ background: SWATCH[c].fill, borderColor: SWATCH[c].stroke }} />
                      </button>
                    ))}
                  </span>
                </li>
              ))}
            </ul>
            <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-sm text-soft">
              <span className="flex flex-wrap gap-x-3">{COLORS.map(c => <span key={c} className="inline-flex items-center gap-1"><span className="h-3 w-3 rounded-full border" style={{ background: SWATCH[c].fill, borderColor: SWATCH[c].stroke }} />{COLOR_LABELS[c]}</span>)}</span>
              <button onClick={() => setShowMore(!showMore)} className="min-h-11 px-2 font-semibold text-denim">{showMore ? "Fewer clothes" : `More clothes (${MORE.length})`}</button>
            </div>
          </div>
        </div>

        <div className="order-first lg:order-none lg:sticky lg:top-6 lg:self-start">
          <Drum items={items} flagged={flagged} spinning={spinning} />

          {items.length > 0 && (
            <ul className="mt-4 flex flex-wrap gap-2" aria-label="In the drum">
              {items.map(i => (
                <li key={i.id} className={`flex items-center gap-1 rounded-full border-[1.5px] bg-paper py-1 pl-3 pr-1 text-sm font-semibold ${flagged.has(i.id) ? "border-terra" : "border-line"}`}>
                  <span className="h-3 w-3 rounded-full border" style={{ background: SWATCH[i.color].fill, borderColor: SWATCH[i.color].stroke }} />
                  {cap(describe(i))}
                  <button onClick={() => remove(i.id)} aria-label={`Remove ${describe(i)}`} className="grid h-8 w-8 place-items-center rounded-full text-soft hover:bg-cream">×</button>
                </li>
              ))}
            </ul>
          )}

          {conflicts.length > 0 && !plan && (
            <div className="mt-4 rounded-xl border-l-4 border-terra bg-paper p-4 text-[15px]" aria-live="polite">
              <p className="font-bold">Heads up: some of this shouldn&apos;t share a machine</p>
              <ul className="mt-1 list-disc pl-5 text-soft">
                {conflicts.filter(c => c.severity === "separate").slice(0, 2).map((c, n) => <li key={n}>{c.message}</li>)}
              </ul>
              <p className="mt-1 text-sm text-soft">Analyze the load and FABRIQ will sort it for you.</p>
            </div>
          )}

          <div className="mt-5 flex flex-wrap gap-3">
            <button onClick={analyze} disabled={!items.length || spinning}
              className="min-h-12 flex-1 whitespace-nowrap rounded-full bg-ink px-6 text-[16px] font-bold text-cream transition disabled:opacity-40">
              {spinning ? "Analyzing…" : items.length ? `Analyze ${items.length} item${items.length > 1 ? "s" : ""}` : "Analyze my load"}
            </button>
            {!items.length
              ? <button onClick={loadSample} className="min-h-12 rounded-full border-[1.5px] border-line bg-paper px-5 font-semibold">Try a sample pile</button>
              : <button onClick={() => change([])} className="min-h-12 rounded-full border-[1.5px] border-line bg-paper px-5 font-semibold">Clear</button>}
          </div>
        </div>
      </section>

      {items.length > 0 && !plan && (
        <div className="fixed inset-x-0 bottom-0 z-20 flex items-center gap-3 border-t border-line bg-cream/95 px-4 py-3 backdrop-blur lg:hidden" style={{ paddingBottom: "max(12px, env(safe-area-inset-bottom))" }}>
          <span className="text-sm font-semibold text-soft">{items.length} in the drum{flagged.size > 0 ? " · needs splitting" : ""}</span>
          <button onClick={analyze} disabled={spinning} className="ml-auto min-h-12 rounded-full bg-ink px-6 font-bold text-cream disabled:opacity-40">
            {spinning ? "Analyzing…" : "Analyze"}
          </button>
        </div>
      )}

      <section id="plan" className="bg-paper">
        {plan && <Results plan={plan} byId={byId} />}
      </section>

      <footer className="mx-auto max-w-[1240px] px-[max(5vw,16px)] py-10 text-sm text-soft">
        Settings are conservative estimates from garment type, not guarantees. Machine cold/warm/hot settings vary by brand, and the care label inside your garment always wins. FABRIQ preview by Jashwanth Reddy Sude.
      </footer>
    </main>
  );
}

function Results({ plan, byId }: { plan: LoadPlan; byId: Map<string, LoadItem> }) {
  const splits = plan.conflicts.filter(c => c.severity === "separate");
  return (
    <div className="fade-up mx-auto max-w-[1240px] px-[max(5vw,16px)] py-12">
      <h2 className="text-[clamp(28px,3.4vw,38px)] font-extrabold leading-tight">
        {plan.groups.length === 1 ? "All good to wash together." : `Split this into ${plan.groups.length} loads.`}
      </h2>
      <p className="mt-2 max-w-[60ch] text-[16px] text-soft">{plan.groups.length === 1 ? "One machine, one set of settings." : "Run each load on its own, with the settings on its card."}</p>
      {plan.excluded.map(e => <p key={e.itemId} className="mt-3 rounded-xl border-l-4 border-terra bg-cream p-3">{e.reason}</p>)}
      <div className="mt-8 grid gap-6 md:grid-cols-2">
        {plan.groups.map((g, n) => <GroupCard key={g.id} g={g} n={n + 1} byId={byId} splits={splits} />)}
      </div>
    </div>
  );
}

function Setting({ k, v, sub }: { k: string; v: string; sub?: string }) {
  return <div className="rounded-xl bg-cream px-3 py-2"><span className="block text-xs font-semibold text-soft">{k}</span><span className="text-[19px] font-extrabold">{v}</span>{sub && <span className="block text-xs text-soft">{sub}</span>}</div>;
}

function GroupCard({ g, n, byId, splits }: { g: WashGroup; n: number; byId: Map<string, LoadItem>; splits: Conflict[] }) {
  const name = (id: string) => cap(describe(byId.get(id)!));
  const dry = g.dryer.setting
    ? `${cap(g.dryer.setting)} dryer${g.dryer.hangItemIds.length + g.dryer.flatItemIds.length ? " (some items hang)" : ""}`
    : g.dryer.flatItemIds.length && !g.dryer.hangItemIds.length ? "Lay flat to dry" : "Hang to dry";
  const summary = `${cap(g.temp)} water · ${cycleName(g.cycle)}${g.cycle === "handWash" ? "" : " cycle"} · ${dry}`;
  const apart = [...new Set(splits.filter(c => g.itemIds.includes(c.a) !== g.itemIds.includes(c.b)).map(c => c.kind))];
  const apartText: Record<string, string> = { dye: "dark dye could run onto lighter clothes", lint: "towel lint sticks to fleece and gym clothes", abrasion: "heavy denim scuffs prints and delicates", handWash: "hand-wash items can't go in the machine", temperature: "they need different water temperatures" };
  return (
    <article className="rounded-2xl border-[1.5px] border-line bg-cream/40 p-5">
      <header className="flex items-center gap-3">
        <span className="grid h-10 w-10 place-items-center rounded-full bg-sage font-extrabold text-[#171A19]">{n}</span>
        <div><h3 className="text-xl font-extrabold">{g.title}</h3><p className="text-sm text-soft">{g.loadSize} load · {g.itemIds.length} item{g.itemIds.length > 1 ? "s" : ""}{g.confidence === "estimated" && " · estimated from garment type"}</p></div>
      </header>
      <p className="mt-3 rounded-xl bg-sage/40 px-3 py-2.5 text-[17px] font-bold leading-snug">{summary}</p>
      {apart.length > 0 && <p className="mt-2 text-sm text-soft"><b>Kept separate because</b> {apart.map(k => apartText[k]).join("; ")}.</p>}
      <ul className="mt-3 flex flex-wrap gap-1.5">
        {g.itemIds.map(id => <li key={id} className="flex items-center gap-1.5 rounded-full bg-paper px-2.5 py-1 text-sm font-semibold"><span className="h-2.5 w-2.5 rounded-full border" style={{ background: SWATCH[byId.get(id)!.color].fill, borderColor: SWATCH[byId.get(id)!.color].stroke }} />{name(id)}</li>)}
      </ul>

      <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Setting k="Water" v={cap(g.temp)} sub={TEMP_RANGE[g.temp]} />
        <Setting k="Cycle" v={cycleName(g.cycle)} />
        <Setting k="Spin" v={g.cycle === "handWash" ? "—" : g.spin} />
        <Setting k="Dryer" v={g.dryer.setting ? cap(g.dryer.setting) : "Air dry"} sub={g.dryer.setting ? "if labels allow" : undefined} />
      </div>
      <p className="mt-3 text-[15px]"><b>Detergent:</b> {g.detergent}{g.noSoftener && <> · <b>no fabric softener</b></>}</p>

      <h4 className="mt-4 text-sm font-bold text-soft">Before you start</h4>
      <ul className="mt-1 space-y-1 text-[15px]">{g.prep.map(p => <li key={p} className="flex gap-2"><span aria-hidden="true" className="text-sage-deep">✓</span>{p}</li>)}</ul>

      {(g.dryer.hangItemIds.length > 0 || g.dryer.flatItemIds.length > 0) && (
        <p className="mt-3 text-[15px]"><b>Keep out of the dryer:</b> {[...g.dryer.hangItemIds.map(id => `${name(id)} (hang)`), ...g.dryer.flatItemIds.map(id => `${name(id)} (lay flat)`)].join(", ")}</p>
      )}

      {g.warnings.map(w => <p key={w} className="mt-3 rounded-lg border-l-4 border-[#D9A441] bg-paper p-3 text-[15px]"><b>Caution:</b> {w}</p>)}

      <details className="mt-4">
        <summary className="cursor-pointer text-[15px] font-semibold text-denim">Why these settings</summary>
        <ul className="mt-2 space-y-2 text-[15px]">{g.reasons.map(r => <li key={r.setting}><b className="block">{cap(r.setting)}</b><span className="text-soft">{r.why}</span></li>)}</ul>
      </details>
    </article>
  );
}
