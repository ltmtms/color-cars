# Colour-a-Car

Kids **print** a car outline on paper, **colour** it with crayons or markers, **scan** it with a browser camera, and watch their handmade cars cruise along a **3-lane animated cartoon road showcase**.

## Live (GitHub Pages)

**https://ltmtms.github.io/color-cars/**

| Route | Purpose |
|--------|---------|
| `/color-cars/` | Home & live mini parade preview |
| `/color-cars/print/` | 6 printable A4 vehicle templates (single, twin, or 6-pack) + scan QR |
| `/color-cars/scan/` | Browser camera / photo scanner with adaptive paper removal, cleanup slider & magic eraser |
| `/color-cars/showcase/` | Animated 3-lane scenic road parade with Day/Sunset/Night themes, honks & Projector Mode |

HTTPS is provided by GitHub Pages (required for mobile camera access).

## Features

- **6 Printable Vehicle Templates**: Sunny Beetle, Turbo Racer, Happy School Bus, Monster Truck, Fire Rescue, and Adventure Camper — single A4, 2-per-sheet, or All-6 class pack, plus SVG download and QR code.
- **Smart In-Browser Paper Scanner**: Adaptive paper white-balance & shadow normalization, exterior flood-fill (keeps uncoloured white windows intact), live cleanup sensitivity slider, colour boost, flip/rotate, magic eraser touch-up, and a 1-click sample sheet test mode.
- **Animated 3-Lane Road Showcase**: Smooth rolling hills with two-way perspective lanes, Day / Sunset / Starry Night themes (with glowing headlights), tap-to-honk & jump animations, real-time cross-tab sync (`BroadcastChannel` + `localStorage`), Garage manager, and fullscreen Projector Mode.

## Run locally

```bash
npm install
npm run dev
```

Open http://localhost:3000 (no `/color-cars` prefix locally).

## Build like CI (static export)

```bash
npm run build:pages
```

Output in `out/` with `basePath` `/color-cars`.

## Deploy

Pushes to `main` run `.github/workflows/deploy-pages.yml` and publish directly to GitHub Pages.
