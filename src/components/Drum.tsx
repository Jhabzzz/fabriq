"use client";
import { GARMENTS, Color } from "@/lib/engine/garments";
import { DRUM_CAPACITY, LoadItem } from "@/lib/engine/planLoad";

export const SWATCH: Record<Color, { fill: string; stroke: string }> = {
  white: { fill: "#FFFFFF", stroke: "#B9B4A7" },
  light: { fill: "#E8DCC6", stroke: "#B9A98A" },
  dark: { fill: "#2B2F2E", stroke: "#2B2F2E" },
  bright: { fill: "#C8553D", stroke: "#A2402B" },
  denim: { fill: "#4A6587", stroke: "#344A66" },
};

const TOP = "M-6 -10 L-12 -6 L-9 -1 L-7 -3 V10 H7 V-3 L9 -1 L12 -6 L6 -10 Q0 -6 -6 -10 Z";
const BOTTOM = "M-8 -10 H8 L9 11 H2 L0 -1 L-2 11 H-9 Z";
const FLAT = "M-10 -7 H10 Q11 -7 11 -6 V6 Q11 7 10 7 H-10 Q-11 7 -11 6 V-6 Q-11 -7 -10 -7 Z";
const shape = (t: LoadItem["type"]) =>
  ["jeans", "sweatpants"].includes(t) ? BOTTOM : ["towel", "sheets", "socks", "underwear", "bra"].includes(t) ? FLAT : TOP;

export function Drum({ items, flagged, spinning }: { items: LoadItem[]; flagged: Set<string>; spinning: boolean }) {
  const weight = items.reduce((t, i) => t + GARMENTS[i.type].weight, 0);
  const fill = Math.min(weight / DRUM_CAPACITY, 1);
  const loads = Math.ceil(weight / DRUM_CAPACITY);
  const C = 2 * Math.PI * 150;

  return (
    <figure className="relative w-full max-w-[420px] mx-auto">
      <svg viewBox="0 0 320 320" className="w-full h-auto" role="img"
        aria-label={items.length ? `Drum with ${items.length} item${items.length > 1 ? "s" : ""}, about ${Math.round(fill * 100)}% of one load` : "Empty washing machine drum"}>
        <defs>
          <radialGradient id="glass" cx="40%" cy="35%" r="75%">
            <stop offset="0%" stopColor="var(--paper)" />
            <stop offset="100%" stopColor="var(--stone)" />
          </radialGradient>
          <clipPath id="porthole"><circle cx="160" cy="160" r="118" /></clipPath>
        </defs>
        {/* Load meter */}
        <circle cx="160" cy="160" r="150" fill="none" stroke="var(--line)" strokeWidth="8" />
        {fill > 0 && <circle cx="160" cy="160" r="150" fill="none" stroke={weight > DRUM_CAPACITY ? "var(--terra)" : "var(--sage-deep)"} strokeWidth="8" strokeLinecap="round"
          strokeDasharray={`${C * fill} ${C}`} transform="rotate(-90 160 160)" style={{ transition: "stroke-dasharray .5s ease" }} />}
        {/* Door ring */}
        <circle cx="160" cy="160" r="134" fill="var(--ink)" />
        <circle cx="160" cy="160" r="122" fill="none" stroke="#5B625F" strokeWidth="3" />
        <circle cx="160" cy="160" r="118" fill="url(#glass)" />
        <g clipPath="url(#porthole)">
          <g className={spinning ? "drum-spin" : ""}>
            {/* drum baffles */}
            {[0, 120, 240].map(a => <rect key={a} x="154" y="44" width="12" height="20" rx="4" fill="var(--line)" transform={`rotate(${a} 160 160)`} />)}
            {items.map((it, i) => {
              const ang = i * 2.39996, r = Math.min(18 + 17 * Math.sqrt(i), 92);
              const x = 160 + r * Math.cos(ang), y = 172 + r * Math.sin(ang) * 0.85;
              const s = SWATCH[it.color];
              return (
                <g key={it.id} transform={`translate(${x} ${y}) rotate(${(i * 47) % 50 - 25}) scale(1.6)`}>
                  <g className="drop-in" style={{ transformBox: "fill-box", transformOrigin: "center" }}>
                    {flagged.has(it.id) && <circle r="15" fill="none" stroke="var(--terra)" strokeWidth="1.6" strokeDasharray="3 2" />}
                    <path d={shape(it.type)} fill={s.fill} stroke={s.stroke} strokeWidth="1" />
                  </g>
                </g>
              );
            })}
          </g>
          {/* glass glare */}
          <path d="M70 110 Q110 60 175 52" fill="none" stroke="#fff" strokeOpacity=".55" strokeWidth="7" strokeLinecap="round" />
        </g>
        {!items.length && <text x="160" y="166" textAnchor="middle" fill="var(--soft)" fontSize="15" fontWeight="600">What&apos;s going in your wash?</text>}
      </svg>
      <figcaption className="mt-2 text-center text-sm text-soft">
        {items.length === 0 ? "Empty drum" : weight > DRUM_CAPACITY ? `Too much for one machine: about ${loads} loads` : `About ${Math.round(fill * 100)}% of one machine`}
      </figcaption>
    </figure>
  );
}
