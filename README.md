# Colour-a-Car

A vibrant, kid-friendly **4-step creative studio**: **pick & print** a car sheet, **colour** on paper (or paint an interactive **Demo Car** right in the browser!), **scan** it with adaptive paper removal, and watch it cruise along a **3-lane animated cartoon highway**.

## Live (GitHub Pages)

**https://ltmtms.github.io/color-cars/**

| Route | Purpose |
|--------|---------|
| `/color-cars/` | Guided 4-Step Colour-a-Car Studio (Pick & Print → Colour & Demo Car → Scan → Road Parade) |
| `/color-cars/print/` | Printable A4 vehicle templates (single, twin, or 6-pack) + scan QR |
| `/color-cars/scan/` | Browser camera / photo / Demo Car scanner with adaptive paper removal & magic eraser |
| `/color-cars/showcase/` | Animated 3-lane scenic road parade with Day/Sunset/Night themes, honks & Projector Mode |

HTTPS is provided by GitHub Pages (required for mobile camera access).

## Features

- **4-Step Guided Studio**: Step-by-step instructions woven directly into every stage (`1. Pick & Print`, `2. Colour & Demo Car`, `3. Scan Your Car`, `4. Road Parade`) in a sunlit, colourful storybook UI.
- **Interactive Demo Car Workshop**: No printer handy? Pick from 6 vehicles, apply 1-click colour combos or paint individual parts with the crayon box, then either test your Demo Car in the Step 3 paper scanner or launch it straight onto the highway.
- **6 Printable Vehicle Templates**: Sunny Beetle, Turbo Racer, Happy School Bus, Monster Truck, Fire Rescue, and Adventure Camper — single A4, 2-per-sheet, or All-6 class pack, plus SVG download and QR code.
- **Smart In-Browser Paper Scanner**: Adaptive paper white-balance & shadow normalization, exterior flood-fill (keeps uncoloured white windows intact), live cleanup sensitivity slider, colour boost, flip/rotate, magic eraser touch-up, and 1-click Demo Car test mode.
- **Animated 3-Lane Road Showcase**: Smooth rolling hills with two-way perspective lanes, Day / Sunset / Starry Night themes (with glowing headlights), tap-to-honk & jump animations, Surprise Demo Car spawner, real-time cross-tab sync (`BroadcastChannel` + `localStorage`), Garage manager, and fullscreen Projector Mode.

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
