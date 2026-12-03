# FABRIQ

**Care for what you wear.**

FABRIQ is a smart clothing-care app. Add everything in your laundry pile and it tells you which items can share a machine, which need their own load, and the exact settings for each one: water temperature, cycle, spin, detergent and drying. It also explains the reason behind every setting.

Live: **https://fabriq-kwpt.vercel.app**

## Why

Many college students and first-time laundry users don't know which clothes can be washed together, what temperature to use, or what dryer heat is safe. Getting it wrong fades, shrinks and ruins clothes. Existing apps decode one care label at a time. FABRIQ plans the **whole load**.

## Features

- **One-tap load builder.** Tap a colour next to a garment to add it to the virtual drum.
- **Live conflict detection.** Flags dye transfer, lint, abrasion (heavy denim vs prints), hand-wash-only items and temperature clashes.
- **Smart load splitting.** Groups the pile into compatible loads that fit a standard washer.
- **Plain-language wash plans.** A one-line summary per load, a prep checklist, drying instructions and the "why" behind each setting.
- **Conservative by design.** No high-heat defaults, no invented detergent doses, and the garment's care label always wins.

## How it works

The care engine (`src/lib/engine/`) is deterministic TypeScript with no AI and no server:

- `garments.ts`: the care-rules dataset (temperature limits, cycle, dryer limits, lint, abrasion, prints, softener rules).
- `planLoad.ts`: finds pairwise conflicts, groups items within drum capacity, then builds a wash and dry plan with reasons for each group.

The rules follow the FABRIQ care knowledge base in `docs/`.

## Tech

Next.js 15 (static export) · TypeScript · Tailwind CSS v4 · Vitest · Vercel

## Run it locally

```bash
npm install
npm run dev      # http://localhost:3000
npx vitest run   # 24 engine tests, including a 500-pile property test
```

## Roadmap

- Fibre and blend input (e.g. 80% cotton / 20% polyester)
- Care-label symbol picker and camera scan
- Step-by-step wash mode with a timer
- Fabric guide and laundry-room guide

---

Built by [Jashwanth Reddy Sude](https://github.com/Jhabzzz). The settings are general guidance; your garment's care label always wins.
