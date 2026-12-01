"use client";
import { useMemo, useState } from "react";
import { GARMENTS, GarmentType, Color, COLOR_LABELS, TEMP_RANGE } from "@/lib/engine/garments";
import { planLoad, findConflicts, describe, cycleName, LoadItem, LoadPlan, WashGroup } from "@/lib/engine/planLoad";
import { Drum, SWATCH } from "@/components/Drum";
import { Wordmark } from "@/components/Logo";

const COLORS = Object.keys(COLOR_LABELS) as Color[];
const TYPES = Object.keys(GARMENTS) as GarmentType[];
const SAMPLE: Omit<LoadItem, "id">[] = [
  { type: "graphicTee", color: "white" }, { type: "graphicTee", color: "dark" }, { type: "hoodie", color: "dark" },
  { type: "jeans", color: "denim", isNew: true }, { type: "activewear", color: "dark" }, { type: "socks", color: "white" }, { type: "towel", color: "white" },
];
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);

export default function Home() {
  const [items, setItems] = useState<LoadItem[]>([]);
  const [color, setColor] = useState<Color>("dark");
  const [isNew, setIsNew] = useState(false);
  const [plan, setPlan] = useState<LoadPlan | null>(null);
  const [spinning, setSpinning] = useState(false);
  const [seq, setSeq] = useState(1);

  const conflicts = useMemo(() => findConflicts(items), [items]);
  const flagged = useMemo(() => new Set(conflicts.filter(c => c.severity === "separate").flatMap(c => [c.a, c.b])), [conflicts]);
  const byId = useMemo(() => new Map(items.map(i => [i.id, i])), [items]);

  const change = (next: LoadItem[]) => { setItems(next); setPlan(null); };
  const add = (type: GarmentType) => { change([...items, { id: `i${seq}`, type, color, isNew: isNew || undefined }]); setSeq(seq + 1); };
  const remove = (id: string) => change(items.filter(i => i.id !== id));
  const loadSample = () => { change(SAMPLE.map((s, n) => ({ ...s, id: `s${seq + n}` }))); setSeq(seq + SAMPLE.length); };
  const analyze = () => {
    const reduce = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setSpinning(true);
    setTimeout(() => { setPlan(planLoad(items)); setSpinning(false); document.getElementById("plan")?.scrollIntoView({ behavior: reduce ? "auto" : "smooth" }); }, reduce ? 0 : 1100);
  };

  return (
    <main className="min-h-dvh">
      <header className="mx-auto flex max-w-[1240px] items-center justify-between px-[max(5vw,16px)] py-5">
        <Wordmark />
        <span className="text-sm text-soft">Smart Load Planner · preview</span>
      </header>

      <section className="mx-auto grid max-w-[1240px] gap-10 px-[max(5vw,16px)] pb-12 pt-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div>
          <h1 className="text-[clamp(36px,5vw,54px)] font-extrabold leading-[1.04] tracking-tight text-balance">Care for what you wear.</h1>
          <p className="mt-3 max-w-[56ch] text-[17px] text-soft">Add everything in your pile. FABRIQ works out what can share a machine, what needs its own load, and the exact settings for each, with the reason behind every one.</p>

          <div className="mt-7">
            <p className="mb-2 text-sm font-semibold text-soft">1 · Pick a colour</p>
            <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Colour">
              {COLORS.map(c => (
                <button key={c} role="radio" aria-checked={color === c} onClick={() => setColor(c)}
                  className={`flex min-h-11 items-center gap-2 rounded-full border-[1.5px] px-4 text-[15px] font-semibold transition ${color === c ? "border-ink bg-ink text-cream" : "border-line bg-paper"}`}>
                  <span className="h-4 w-4 rounded-full border" style={{ background: SWATCH[c].fill, borderColor: SWATCH[c].stroke }} />
                  {COLOR_LABELS[c]}
                </button>
              ))}
              <label className="flex min-h-11 cursor-pointer items-center gap-2 rounded-full border-[1.5px] border-line bg-paper px-4 text-[15px] font-semibold">
                <input type="checkbox" checked={isNew} onChange={e => setIsNew(e.target.checked)} className="h-4 w-4 accent-[var(--sage-deep)]" />
                New (first few washes)
              </label>
            </div>
          </div>

          <div className="mt-6">
            <p className="mb-2 text-sm font-semibold text-soft">2 · Tap to add to the drum</p>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {TYPES.map(t => (
                <button key={t} onClick={() => add(t)}
                  className="min-h-12 rounded-xl border-[1.5px] border-line bg-paper px-3 py-2 text-left text-[15px] font-semibold transition hover:border-sage-deep active:scale-[.98]">
                  {GARMENTS[t].label}
                  <span className="block text-xs font-normal text-soft">{GARMENTS[t].fabric}</span>
                </button>
              ))}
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
              {spinning ? "Analyzing…" : "Analyze my load"}
            </button>
            {!items.length
              ? <button onClick={loadSample} className="min-h-12 rounded-full border-[1.5px] border-line bg-paper px-5 font-semibold">Try a sample pile</button>
              : <button onClick={() => change([])} className="min-h-12 rounded-full border-[1.5px] border-line bg-paper px-5 font-semibold">Clear</button>}
          </div>
        </div>
      </section>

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
      {splits.length > 0 && (
        <details className="mt-3 max-w-[70ch] text-[15px]">
          <summary className="cursor-pointer font-semibold text-denim">Why these were split ({splits.length})</summary>
          <ul className="mt-2 list-disc pl-5 text-soft">{splits.map((c, n) => <li key={n}>{c.message}</li>)}</ul>
        </details>
      )}
      {plan.excluded.map(e => <p key={e.itemId} className="mt-3 rounded-xl border-l-4 border-terra bg-cream p-3">{e.reason}</p>)}
      <div className="mt-8 grid gap-6 md:grid-cols-2">
        {plan.groups.map((g, n) => <GroupCard key={g.id} g={g} n={n + 1} byId={byId} />)}
      </div>
    </div>
  );
}

function Setting({ k, v, sub }: { k: string; v: string; sub?: string }) {
  return <div className="rounded-xl bg-cream px-3 py-2"><span className="block text-xs font-semibold text-soft">{k}</span><span className="text-[19px] font-extrabold">{v}</span>{sub && <span className="block text-xs text-soft">{sub}</span>}</div>;
}

function GroupCard({ g, n, byId }: { g: WashGroup; n: number; byId: Map<string, LoadItem> }) {
  const name = (id: string) => cap(describe(byId.get(id)!));
  return (
    <article className="rounded-2xl border-[1.5px] border-line bg-cream/40 p-5">
      <header className="flex items-center gap-3">
        <span className="grid h-10 w-10 place-items-center rounded-full bg-sage font-extrabold text-[#171A19]">{n}</span>
        <div><h3 className="text-xl font-extrabold">{g.title}</h3><p className="text-sm text-soft">{g.loadSize} load · {g.itemIds.length} item{g.itemIds.length > 1 ? "s" : ""}{g.confidence === "estimated" && " · estimated from garment type"}</p></div>
      </header>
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
