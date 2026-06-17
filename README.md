# CAT Yard Plan Simulator

A 3D Three.js visualization of the dump-yard planner's output — Caterpillar mining haul trucks executing planned routes across **all 30 scenarios** from the trained model (`phase3_v5.5_conflict_resolved`).

## What you're looking at

- **30 scenarios** across 10 base yards, each with an `orig` layout plus augmented variants the planner stress-tested. Switch with the **Scenario** picker in the top bar.
- **5 Caterpillar mining trucks** per scenario (797F / 793F / 789D / 785D / 777G) at real-world scale.
- **Real yard polygon** + **real pile positions** extracted directly from each scenario's visualization PNG via a custom image-analysis pipeline (matplotlib axes calibration → cyan-boundary flood fill → contour-walk + RDP, with a convex-hull fallback for polygons with broken stroke).
- **All five route lines visible at once** — selected truck's route is brighter and thicker; queued trucks' routes are dimmer.
- **Live dump-bed tilt + cascading material particles + growing dirt mound** at each dump point.

Each truck cycles through 4 phases driven by the model's planned times:
1. **Travel** — drive forward from entry along the smoothed waypoint path
2. **Align** — back into the dump position (reverse motion, wheels reverse)
3. **Dump** — pivot the dump bed up ~50°, cascading material particles, mound grows
4. **Exit** — drive back to the entry gate

## Run it

```bash
npm install
npm run dev
```

Then open <http://localhost:5173>.

## Controls

- **Scenario picker** (top bar) — switch between any of the 30 scenarios
- **Play / pause** — bottom-center yellow button
- **±10s skip** — chevron buttons either side
- **Speed** — 1× / 2× / 4× / 8× toggles bottom-right
- **Staggered / Concurrent** — toggle in the bottom-right. Staggered is the planner's actual conflict-free schedule (each truck waits its slot); Concurrent starts all five trucks at t=0 for an at-a-glance view.
- **Scrub** — drag anywhere on the timeline bar
- **Camera** — left-drag rotates, right-drag pans, scroll zooms
- **Select truck** — click a card in the left rail, or click the truck in the 3D view
- **About this plan** (top-right) — full-screen panel with the model's headline KPIs and methodology

## Project layout

```
src/
├── App.jsx                     shell + scenario switching state
├── styles.css                  CAT brand palette, industrial type
├── data/
│   ├── scenarios.json          all 30 scenarios bundled (plan + yard geometry)
│   ├── truckSpecs.js           real CAT truck dimensions
│   └── pathing.js              waypoint interpolation + phase logic + mode mapping
├── hooks/
│   └── useSimulation.js        RAF-driven time loop
├── scene/
│   ├── Scene3D.jsx             canvas, lights, sky, camera
│   ├── Truck.jsx               procedural Cat haul truck
│   ├── DumpParticles.jsx       cascade + dust trail
│   └── Yard.jsx                ground, polygon, cones, piles, gate, route lines
└── ui/
    ├── TopBar.jsx              brand + scenario picker + meta
    ├── ScenarioPicker.jsx      grouped-by-yard dropdown
    ├── TruckRail.jsx           left fleet list
    ├── TelemetryPanel.jsx      right live-data panel
    ├── Timeline.jsx            bottom transport + mode toggle
    └── AboutOverlay.jsx        full-screen project narrative
```

## How the 30 scenarios were loaded

The trained-model plan JSONs in `plans/` don't include the yard polygon or pile positions — only references. So I wrote a Python script (not shipped with the frontend, but documented here) that:

1. Reads each scenario's visualization PNG from `visualizations/`
2. Locates the matplotlib axes box by finding the longest dark spine lines
3. Reads axis tick positions to calibrate pixel → meter mapping
4. Detects the cyan polygon boundary by color threshold; flood-fills the exterior to identify the interior; traces the interior shell; RDP-simplifies to polygon vertices
5. Detects gray pile blobs in the plot area; fits each blob's center and effective radius
6. For scenarios where the cyan stroke has gaps (yard 096, 097), falls back to a convex hull of the cyan pixels

Result: `scenarios.json` (363 KB) bundles all 30 scenarios with verified geometry + the original plan data.

## Design notes

- **Palette** uses Caterpillar's actual brand yellow (`#FFCD11`, PMS 109), haul-orange safety accents (`#E87722`), and a tan dirt-yard surface (`#B59563`).
- **Type** pairs Barlow Condensed (industrial signage feel) with Inter (UI body) and JetBrains Mono (telemetry data).
- **Truck model** is fully procedural — no GLB downloads — modeled on real Cat 793F/797F proportions.
- **All routes always visible** — the selected truck's route is brighter and thicker; others are dimmer and use each truck's accent color.
