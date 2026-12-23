import fs from "fs/promises";
import path from "path";
import sharp from "sharp";
import { carOutlineSvg, VEHICLE_TEMPLATES } from "./car-svg";
import {
  INDEX_PATH,
  IMAGES_DIR,
  DATA_DIR,
  ensureWritableDataBootstrapped,
} from "./paths";
import type { CarsIndex } from "./types";

const DEMO_IDS: Record<string, string> = {
  beetle: "demo-beetle-sunny",
  racer: "demo-racer-zoom",
  bus: "demo-bus-bubbles",
  monster: "demo-monster-stomper",
  firetruck: "demo-firetruck-blaze",
  camper: "demo-camper-sky",
};

let seeding: Promise<void> | null = null;

export async function ensureSeedCars(force = false) {
  if (force) {
    await seedOnce(true);
    return;
  }
  if (!seeding) seeding = seedOnce(false);
  await seeding;
}

async function seedOnce(force: boolean) {
  await ensureWritableDataBootstrapped();
  await fs.mkdir(IMAGES_DIR, { recursive: true });

  if (!force) {
    try {
      await fs.access(INDEX_PATH);
      const raw = await fs.readFile(INDEX_PATH, "utf-8");
      const index = JSON.parse(raw) as CarsIndex;
      if (index.cars.length > 0) return;
    } catch {
      /* no index yet */
    }
  } else {
    // Clean old images when force-regenerating
    try {
      const existing = await fs.readdir(IMAGES_DIR);
      await Promise.all(
        existing
          .filter((f) => f.endsWith(".png"))
          .map((f) => fs.unlink(path.join(IMAGES_DIR, f)))
      );
    } catch {
      /* ignore */
    }
  }

  const cars: CarsIndex["cars"] = [];
  const baseTime = new Date("2026-10-26T12:00:00.000Z").getTime();

  for (let i = 0; i < VEHICLE_TEMPLATES.length; i++) {
    const tpl = VEHICLE_TEMPLATES[i];
    const svg = carOutlineSvg({
      template: tpl.id,
      strokeOnly: false,
      strokeWidth: 8,
      withWhitePaperBg: false,
    });

    const id = DEMO_IDS[tpl.id] ?? `demo-${tpl.id}`;
    const filename = `${id}.png`;

    // Render with full transparent background and clean trim + subtle padding
    const png = await sharp(Buffer.from(svg), { density: 180 })
      .trim()
      .resize(620, 360, {
        fit: "inside",
        withoutEnlargement: true,
        background: { r: 0, g: 0, b: 0, alpha: 0 },
      })
      .extend({
        top: 8,
        bottom: 8,
        left: 8,
        right: 8,
        background: { r: 0, g: 0, b: 0, alpha: 0 },
      })
      .png()
      .toBuffer();

    await fs.writeFile(path.join(IMAGES_DIR, filename), png);
    cars.push({
      id,
      filename,
      createdAt: new Date(baseTime + i * 60000).toISOString(),
      displayName: tpl.defaultDriverName,
      demo: true,
    });
  }

  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.writeFile(INDEX_PATH, JSON.stringify({ cars }, null, 2), "utf-8");
}
