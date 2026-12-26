/** Pure browser canvas paper-to-car extractor — adaptive lighting, exterior flood-fill, tight crop & colour boost. */

import {
  VEHICLE_TEMPLATES,
  carOutlineSvg,
  type VehicleTemplateId,
} from "@/lib/car-svg";

export type ExtractOptions = {
  maxEdge?: number;
  /** 0..100 (default 50). Higher removes more shadowed/off-white paper. */
  sensitivity?: number;
  /** Keep uncoloured white areas enclosed inside the black car outline (default true). */
  keepInteriorWhite?: boolean;
  /** Gently boost crayon/marker vibrancy (default true). */
  boostColors?: boolean;
  /** Flip result left-to-right so car faces right on the road (default false). */
  flipHorizontal?: boolean;
  /** Rotate source clockwise by N * 90deg (0..3). */
  rotateQuarterTurns?: number;
  /** Optional normalised 0..1 crop box from viewfinder guide. */
  cropRegion?: { x: number; y: number; w: number; h: number };
};

function clampByte(v: number): number {
  return v < 0 ? 0 : v > 255 ? 255 : Math.round(v);
}

function prepareSourceCanvas(
  source: HTMLCanvasElement,
  maxEdge: number,
  rotateQuarterTurns: number,
  cropRegion?: { x: number; y: number; w: number; h: number }
): HTMLCanvasElement {
  const sx = cropRegion ? Math.round(cropRegion.x * source.width) : 0;
  const sy = cropRegion ? Math.round(cropRegion.y * source.height) : 0;
  const sw = cropRegion
    ? Math.max(1, Math.round(cropRegion.w * source.width))
    : source.width;
  const sh = cropRegion
    ? Math.max(1, Math.round(cropRegion.h * source.height))
    : source.height;

  const turns = ((rotateQuarterTurns % 4) + 4) % 4;
  const rotW = turns % 2 === 1 ? sh : sw;
  const rotH = turns % 2 === 1 ? sw : sh;

  const scale =
    Math.max(rotW, rotH) > maxEdge ? maxEdge / Math.max(rotW, rotH) : 1;
  const outW = Math.max(1, Math.round(rotW * scale));
  const outH = Math.max(1, Math.round(rotH * scale));

  const work = document.createElement("canvas");
  work.width = outW;
  work.height = outH;
  const ctx = work.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("Canvas unavailable");

  ctx.save();
  ctx.translate(outW / 2, outH / 2);
  ctx.rotate((turns * Math.PI) / 2);
  const drawW = turns % 2 === 1 ? outH : outW;
  const drawH = turns % 2 === 1 ? outW : outH;
  ctx.drawImage(source, sx, sy, sw, sh, -drawW / 2, -drawH / 2, drawW, drawH);
  ctx.restore();
  return work;
}

/** Estimate ambient paper colour from the brightest perimeter pixels. */
function estimatePaperColor(
  data: Uint8ClampedArray,
  w: number,
  h: number
): { r: number; g: number; b: number; lum: number } {
  const samples: { r: number; g: number; b: number; lum: number }[] = [];
  const marginX = Math.max(4, Math.floor(w * 0.05));
  const marginY = Math.max(4, Math.floor(h * 0.05));
  const step = Math.max(1, Math.floor(Math.min(w, h) / 140));

  const pushPx = (x: number, y: number) => {
    const o = (y * w + x) * 4;
    const r = data[o];
    const g = data[o + 1];
    const b = data[o + 2];
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const sat = max === 0 ? 0 : (max - min) / max;
    const lum = 0.299 * r + 0.587 * g + 0.114 * b;
    if (lum > 110 && sat < 0.28) {
      samples.push({ r, g, b, lum });
    }
  };

  for (let x = 0; x < w; x += step) {
    for (let y = 0; y < marginY; y += step) pushPx(x, y);
    for (let y = h - marginY; y < h; y += step) pushPx(x, y);
  }
  for (let y = marginY; y < h - marginY; y += step) {
    for (let x = 0; x < marginX; x += step) pushPx(x, y);
    for (let x = w - marginX; x < w; x += step) pushPx(x, y);
  }

  if (samples.length < 16) {
    return { r: 245, g: 245, b: 242, lum: 245 };
  }

  samples.sort((a, b) => a.lum - b.lum);
  // Use upper-middle band (50%..85%) to avoid both dark table corners and blown-out glare
  const start = Math.floor(samples.length * 0.5);
  const end = Math.max(start + 1, Math.floor(samples.length * 0.85));
  let sr = 0;
  let sg = 0;
  let sb = 0;
  let count = 0;
  for (let i = start; i < end; i++) {
    sr += samples[i].r;
    sg += samples[i].g;
    sb += samples[i].b;
    count++;
  }
  const r = sr / count;
  const g = sg / count;
  const b = sb / count;
  return { r, g, b, lum: 0.299 * r + 0.587 * g + 0.114 * b };
}

/** Build a coarse local paper brightness grid so uneven room shadows don't break segmentation. */
function buildLocalLumGrid(
  data: Uint8ClampedArray,
  w: number,
  h: number,
  globalPaperLum: number,
  gridSize = 10
): Float32Array {
  const grid = new Float32Array(gridSize * gridSize);
  const cellW = w / gridSize;
  const cellH = h / gridSize;

  for (let gy = 0; gy < gridSize; gy++) {
    for (let gx = 0; gx < gridSize; gx++) {
      const x0 = Math.floor(gx * cellW);
      const y0 = Math.floor(gy * cellH);
      const x1 = Math.min(w, Math.floor((gx + 1) * cellW));
      const y1 = Math.min(h, Math.floor((gy + 1) * cellH));
      const lums: number[] = [];
      const stride = Math.max(2, Math.floor(Math.min(cellW, cellH) / 14));
      for (let y = y0; y < y1; y += stride) {
        for (let x = x0; x < x1; x += stride) {
          const o = (y * w + x) * 4;
          const r = data[o];
          const g = data[o + 1];
          const b = data[o + 2];
          const max = Math.max(r, g, b);
          const min = Math.min(r, g, b);
          const sat = max === 0 ? 0 : (max - min) / max;
          if (sat < 0.28) {
            lums.push(0.299 * r + 0.587 * g + 0.114 * b);
          }
        }
      }
      if (lums.length >= 4) {
        lums.sort((a, b) => a - b);
        const p85 = lums[Math.floor(lums.length * 0.85)];
        // Clamp so dark car interiors don't drag local paper luminance too low
        grid[gy * gridSize + gx] = Math.max(globalPaperLum * 0.72, Math.min(255, p85));
      } else {
        grid[gy * gridSize + gx] = globalPaperLum;
      }
    }
  }
  return grid;
}

function sampleGrid(
  grid: Float32Array,
  gridSize: number,
  u: number,
  v: number
): number {
  const gx = Math.max(0, Math.min(gridSize - 1.001, u * (gridSize - 1)));
  const gy = Math.max(0, Math.min(gridSize - 1.001, v * (gridSize - 1)));
  const x0 = Math.floor(gx);
  const y0 = Math.floor(gy);
  const x1 = Math.min(gridSize - 1, x0 + 1);
  const y1 = Math.min(gridSize - 1, y0 + 1);
  const fx = gx - x0;
  const fy = gy - y0;
  const top =
    grid[y0 * gridSize + x0] * (1 - fx) + grid[y0 * gridSize + x1] * fx;
  const bot =
    grid[y1 * gridSize + x0] * (1 - fx) + grid[y1 * gridSize + x1] * fx;
  return top * (1 - fy) + bot * fy;
}

/** 4-neighbour flood fill from image borders through paper candidate pixels. */
function floodFillExteriorPaper(
  paperCandidate: Uint8Array,
  w: number,
  h: number
): Uint8Array {
  const exterior = new Uint8Array(w * h);
  const queue = new Int32Array(w * h);
  let head = 0;
  let tail = 0;

  const trySeed = (idx: number) => {
    if (paperCandidate[idx] && !exterior[idx]) {
      exterior[idx] = 1;
      queue[tail++] = idx;
    }
  };

  for (let x = 0; x < w; x++) {
    trySeed(x);
    trySeed((h - 1) * w + x);
  }
  for (let y = 0; y < h; y++) {
    trySeed(y * w);
    trySeed(y * w + (w - 1));
  }

  while (head < tail) {
    const idx = queue[head++];
    const x = idx % w;
    const y = (idx / w) | 0;
    if (x > 0) {
      const n = idx - 1;
      if (paperCandidate[n] && !exterior[n]) {
        exterior[n] = 1;
        queue[tail++] = n;
      }
    }
    if (x < w - 1) {
      const n = idx + 1;
      if (paperCandidate[n] && !exterior[n]) {
        exterior[n] = 1;
        queue[tail++] = n;
      }
    }
    if (y > 0) {
      const n = idx - w;
      if (paperCandidate[n] && !exterior[n]) {
        exterior[n] = 1;
        queue[tail++] = n;
      }
    }
    if (y < h - 1) {
      const n = idx + w;
      if (paperCandidate[n] && !exterior[n]) {
        exterior[n] = 1;
        queue[tail++] = n;
      }
    }
  }

  return exterior;
}

/** Select the best foreground component representing the coloured car. */
function selectCarComponent(
  foreground: Uint8Array,
  w: number,
  h: number
): Uint8Array {
  const totalPx = w * h;
  const minArea = totalPx * 0.012;
  const visited = new Uint8Array(totalPx);
  const queue = new Int32Array(totalPx);
  const bestMask = new Uint8Array(totalPx);

  let bestScore = -1;
  let bestPixels: number[] | null = null;

  const cx = w * 0.5;
  const cy = h * 0.5;
  const maxCenterDist = Math.hypot(cx, cy);

  for (let i = 0; i < totalPx; i++) {
    if (!foreground[i] || visited[i]) continue;
    let head = 0;
    let tail = 0;
    visited[i] = 1;
    queue[tail++] = i;

    const comp: number[] = [];
    let borderTouches = 0;
    let sumX = 0;
    let sumY = 0;

    while (head < tail) {
      const idx = queue[head++];
      comp.push(idx);
      const x = idx % w;
      const y = (idx / w) | 0;
      sumX += x;
      sumY += y;
      if (x <= 1 || x >= w - 2 || y <= 1 || y >= h - 2) borderTouches++;

      if (x > 0) {
        const n = idx - 1;
        if (foreground[n] && !visited[n]) {
          visited[n] = 1;
          queue[tail++] = n;
        }
      }
      if (x < w - 1) {
        const n = idx + 1;
        if (foreground[n] && !visited[n]) {
          visited[n] = 1;
          queue[tail++] = n;
        }
      }
      if (y > 0) {
        const n = idx - w;
        if (foreground[n] && !visited[n]) {
          visited[n] = 1;
          queue[tail++] = n;
        }
      }
      if (y < h - 1) {
        const n = idx + w;
        if (foreground[n] && !visited[n]) {
          visited[n] = 1;
          queue[tail++] = n;
        }
      }
    }

    if (comp.length < minArea) continue;
    // Reject full-frame dark blobs covering > 92% of the entire frame
    if (comp.length > totalPx * 0.92) continue;

    const avgX = sumX / comp.length;
    const avgY = sumY / comp.length;
    const distFromCenter = Math.hypot(avgX - cx, avgY - cy) / maxCenterDist;
    const borderRatio = borderTouches / Math.max(1, 2 * (w + h));

    // Strongly favour large, centered components that aren't stuck to the frame border (desk edge)
    const centerWeight = Math.max(0.25, 1.35 - distFromCenter);
    const borderPenalty = borderRatio > 0.12 ? 0.35 : 1.0;
    const score = comp.length * centerWeight * borderPenalty;

    if (score > bestScore) {
      bestScore = score;
      bestPixels = comp;
    }
  }

  if (bestPixels) {
    for (const idx of bestPixels) bestMask[idx] = 1;
  }
  return bestMask;
}

/** Boost crayon vibrancy while keeping black ink outlines crisp. */
function enhanceCrayonColor(
  r: number,
  g: number,
  b: number
): [number, number, number] {
  const lum = 0.299 * r + 0.587 * g + 0.114 * b;
  // Dark ink stays crisp & rich
  if (lum < 58) {
    return [clampByte(r * 0.85), clampByte(g * 0.85), clampByte(b * 0.85)];
  }
  // Gentle contrast + saturation boost
  const satBoost = 1.24;
  let nr = lum + (r - lum) * satBoost;
  let ng = lum + (g - lum) * satBoost;
  let nb = lum + (b - lum) * satBoost;

  const contrast = 1.06;
  nr = (nr - 128) * contrast + 128;
  ng = (ng - 128) * contrast + 128;
  nb = (nb - 128) * contrast + 128;
  return [clampByte(nr), clampByte(ng), clampByte(nb)];
}

export function extractCarFromCanvas(
  sourceCanvas: HTMLCanvasElement,
  options: ExtractOptions = {}
): HTMLCanvasElement {
  const maxEdge = options.maxEdge ?? 900;
  const sensitivity = Math.max(0, Math.min(100, options.sensitivity ?? 50));
  const keepInteriorWhite = options.keepInteriorWhite ?? true;
  const boostColors = options.boostColors ?? true;
  const flipHorizontal = options.flipHorizontal ?? false;
  const rotateQuarterTurns = options.rotateQuarterTurns ?? 0;

  const work = prepareSourceCanvas(
    sourceCanvas,
    maxEdge,
    rotateQuarterTurns,
    options.cropRegion
  );
  const w = work.width;
  const h = work.height;
  const ctx = work.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("Canvas unavailable");
  const { data } = ctx.getImageData(0, 0, w, h);

  const paper = estimatePaperColor(data, w, h);
  const gridSize = 10;
  const localLumGrid = buildLocalLumGrid(data, w, h, paper.lum, gridSize);

  const s = sensitivity / 100;
  const satThresh = 0.09 + s * 0.15; // 0.09 .. 0.24
  const chromaThresh = 24 + s * 34; // 24 .. 58
  const lumFactor = 0.88 - s * 0.24; // 0.88 .. 0.64

  const paperCandidate = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) {
    const v = y / Math.max(1, h - 1);
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      const o = i * 4;
      const r = data[o];
      const g = data[o + 1];
      const b = data[o + 2];
      const a = data[o + 3];
      if (a < 20) {
        paperCandidate[i] = 1;
        continue;
      }
      const max = Math.max(r, g, b);
      const min = Math.min(r, g, b);
      const sat = max === 0 ? 0 : (max - min) / max;
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;

      const localPaper = sampleGrid(localLumGrid, gridSize, x / Math.max(1, w - 1), v);
      const lumThresh = localPaper * lumFactor;

      if (lum > 246 && sat < 0.07) {
        paperCandidate[i] = 1;
        continue;
      }
      if (lum >= lumThresh && sat <= satThresh) {
        const scale = lum > 10 ? paper.lum / lum : 1;
        const dr = r * scale - paper.r;
        const dg = g * scale - paper.g;
        const db = b * scale - paper.b;
        const chromaDist = Math.hypot(dr, dg, db);
        if (chromaDist <= chromaThresh) {
          paperCandidate[i] = 1;
        }
      }
    }
  }

  const exteriorPaper = floodFillExteriorPaper(paperCandidate, w, h);
  const foreground = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) {
    foreground[i] = keepInteriorWhite
      ? exteriorPaper[i]
        ? 0
        : 1
      : paperCandidate[i]
        ? 0
        : 1;
  }

  const mask = selectCarComponent(foreground, w, h);

  // Compute tight bounding box & feathered alpha
  let minX = w;
  let minY = h;
  let maxX = -1;
  let maxY = -1;

  const alpha = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      if (!mask[i]) continue;
      // Count 4-neighbours inside mask
      let nb = 0;
      if (x > 0 && mask[i - 1]) nb++;
      if (x < w - 1 && mask[i + 1]) nb++;
      if (y > 0 && mask[i - w]) nb++;
      if (y < h - 1 && mask[i + w]) nb++;

      if (nb === 4) {
        alpha[i] = 255;
      } else if (nb >= 2) {
        const o = i * 4;
        const lum = 0.299 * data[o] + 0.587 * data[o + 1] + 0.114 * data[o + 2];
        // Trim bright white fringe pixels softly, keep dark ink edges solid
        alpha[i] = lum > paper.lum * 0.72 ? 85 : 220;
      } else {
        alpha[i] = 0;
      }

      if (alpha[i] > 20) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  if (maxX <= minX || maxY <= minY) {
    throw new Error(
      "Could not spot the car on the paper — try brighter light or adjust the Paper Cleanup slider."
    );
  }

  // Paint full masked image onto intermediate canvas
  const fullOut = document.createElement("canvas");
  fullOut.width = w;
  fullOut.height = h;
  const fullCtx = fullOut.getContext("2d");
  if (!fullCtx) throw new Error("Canvas unavailable");
  const outImg = fullCtx.createImageData(w, h);

  for (let i = 0; i < w * h; i++) {
    const a = alpha[i];
    if (!a) continue;
    const o = i * 4;
    if (boostColors) {
      const [r, g, b] = enhanceCrayonColor(data[o], data[o + 1], data[o + 2]);
      outImg.data[o] = r;
      outImg.data[o + 1] = g;
      outImg.data[o + 2] = b;
    } else {
      outImg.data[o] = data[o];
      outImg.data[o + 1] = data[o + 1];
      outImg.data[o + 2] = data[o + 2];
    }
    outImg.data[o + 3] = a;
  }
  fullCtx.putImageData(outImg, 0, 0);

  // Tightly crop with clean 4% margin and cap at 640px wide for crisp rendering + compact storage
  const bw = maxX - minX + 1;
  const bh = maxY - minY + 1;
  const pad = Math.round(Math.max(bw, bh) * 0.04);
  const cropX = Math.max(0, minX - pad);
  const cropY = Math.max(0, minY - pad);
  const cropW = Math.min(w - cropX, bw + pad * 2);
  const cropH = Math.min(h - cropY, bh + pad * 2);

  const outScale = Math.max(cropW, cropH) > 640 ? 640 / Math.max(cropW, cropH) : 1;
  const finalW = Math.max(1, Math.round(cropW * outScale));
  const finalH = Math.max(1, Math.round(cropH * outScale));

  const finalCanvas = document.createElement("canvas");
  finalCanvas.width = finalW;
  finalCanvas.height = finalH;
  const finalCtx = finalCanvas.getContext("2d");
  if (!finalCtx) throw new Error("Canvas unavailable");

  if (flipHorizontal) {
    finalCtx.translate(finalW, 0);
    finalCtx.scale(-1, 1);
  }
  finalCtx.drawImage(
    fullOut,
    cropX,
    cropY,
    cropW,
    cropH,
    0,
    0,
    finalW,
    finalH
  );
  return finalCanvas;
}

export function canvasToPngBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error("Could not encode PNG"))),
      "image/png"
    );
  });
}

/**
 * Renders a custom-painted Demo Car onto a realistic simulated paper photo
 * (warm off-white paper, subtle lighting gradient, slight tilt) so kids/teachers
 * can test the exact camera scanner pipeline with their Demo Car!
 */
export async function renderDemoCarPaperPhotoCanvas(options: {
  templateId: VehicleTemplateId;
  palette: Partial<import("@/lib/car-svg").VehiclePalette>;
  driverName?: string;
}): Promise<{ canvas: HTMLCanvasElement; suggestedName: string }> {
  const pick =
    VEHICLE_TEMPLATES.find((v) => v.id === options.templateId) ??
    VEHICLE_TEMPLATES[0];

  const svg = carOutlineSvg({
    template: pick.id,
    strokeOnly: false,
    strokeWidth: 9,
    palette: options.palette,
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    const blob = new Blob([svg], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    el.onload = () => {
      URL.revokeObjectURL(url);
      resolve(el);
    };
    el.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Failed to render demo car"));
    };
    el.src = url;
  });

  const canvas = document.createElement("canvas");
  canvas.width = 960;
  canvas.height = 720;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas unavailable");

  // Warm classroom lighting gradient across white paper
  const grad = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
  grad.addColorStop(0, "#f7f3e8");
  grad.addColorStop(0.5, "#f0eadb");
  grad.addColorStop(1, "#e5dcc8");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Subtle registration corners like the printed sheet
  ctx.strokeStyle = "#c4d6e8";
  ctx.lineWidth = 4;
  const m = 64;
  ctx.beginPath();
  ctx.moveTo(m, m + 30); ctx.lineTo(m, m); ctx.lineTo(m + 30, m);
  ctx.moveTo(canvas.width - m - 30, m); ctx.lineTo(canvas.width - m, m); ctx.lineTo(canvas.width - m, m + 30);
  ctx.moveTo(m, canvas.height - m - 30); ctx.lineTo(m, canvas.height - m); ctx.lineTo(m + 30, canvas.height - m);
  ctx.moveTo(canvas.width - m - 30, canvas.height - m); ctx.lineTo(canvas.width - m, canvas.height - m); ctx.lineTo(canvas.width - m, canvas.height - m - 30);
  ctx.stroke();

  // Draw slightly tilted car in the middle of the sheet
  ctx.save();
  ctx.translate(canvas.width / 2, canvas.height / 2);
  ctx.rotate(((Math.random() - 0.5) * 3.5 * Math.PI) / 180);
  const drawW = 660;
  const drawH = (drawW * 260) / 460;
  ctx.drawImage(img, -drawW / 2, -drawH / 2, drawW, drawH);
  ctx.restore();

  return {
    canvas,
    suggestedName: options.driverName?.trim() || `${pick.defaultDriverName} Demo`,
  };
}

/**
 * Renders a custom-painted Demo Car directly to a transparent PNG blob for instant launch onto the road.
 */
export async function renderDemoCarCutoutBlob(options: {
  templateId: VehicleTemplateId;
  palette: Partial<import("@/lib/car-svg").VehiclePalette>;
}): Promise<Blob> {
  const svg = carOutlineSvg({
    template: options.templateId,
    strokeOnly: false,
    strokeWidth: 9,
    palette: options.palette,
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    const blob = new Blob([svg], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    el.onload = () => {
      URL.revokeObjectURL(url);
      resolve(el);
    };
    el.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Failed to render demo car"));
    };
    el.src = url;
  });

  const canvas = document.createElement("canvas");
  canvas.width = 690;
  canvas.height = 390;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas unavailable");
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  return canvasToPngBlob(canvas);
}

/**
 * Generates a realistic simulated phone photo of a kid-coloured paper printout
 * (warm off-white paper, subtle lighting gradient, slight tilt) to test the real scanner pipeline!
 */
export async function generateSamplePaperPhotoCanvas(
  templateId?: VehicleTemplateId
): Promise<{ canvas: HTMLCanvasElement; suggestedName: string }> {
  const pick =
    VEHICLE_TEMPLATES.find((v) => v.id === templateId) ??
    VEHICLE_TEMPLATES[Math.floor(Math.random() * VEHICLE_TEMPLATES.length)];

  const crayonPalettes = [
    { body: "#ff5c8a", accent: "#ffd166", window: "#d8f3ff", detail: "#60a5fa" },
    { body: "#38bdf8", accent: "#facc15", window: "#fff9db", detail: "#fb7185" },
    { body: "#4ade80", accent: "#fb923c", window: "#e0f2fe", detail: "#f472b6" },
    { body: "#fb923c", accent: "#fde047", window: "#dff6ff", detail: "#22d3ee" },
    { body: "#f472b6", accent: "#34d399", window: "#fff9db", detail: "#38bdf8" },
  ];
  const p = crayonPalettes[Math.floor(Math.random() * crayonPalettes.length)];

  return renderDemoCarPaperPhotoCanvas({
    templateId: pick.id,
    palette: p,
    driverName: `${pick.defaultDriverName} Jr`,
  });
}
