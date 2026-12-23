/** Scenic multi-lane rolling road math (viewBox 0 0 1200 640). */

export const ROAD_VIEWBOX = { w: 1200, h: 640 };

export type SkyTheme = "day" | "sunset" | "night";

export type RoadLane = {
  id: "hillside" | "boulevard" | "expressway";
  label: string;
  /** +1 = left-to-right, -1 = right-to-left */
  direction: 1 | -1;
  /** Visual perspective scale for cars on this lane */
  scale: number;
  /** Base speed in SVG units per second */
  baseSpeed: number;
  /** Z-index layer order */
  zIndex: number;
  /** Road asphalt half-width */
  roadWidth: number;
  /** Exact Y position of the wheel contact line at SVG coordinate x */
  yAt: (x: number) => number;
};

export const ROAD_LANES: RoadLane[] = [
  {
    id: "hillside",
    label: "Hillside Scenic Road",
    direction: 1,
    scale: 0.62,
    baseSpeed: 76,
    zIndex: 10,
    roadWidth: 36,
    yAt: (x: number) =>
      374 +
      Math.sin((x / 1200) * Math.PI * 2 + 0.4) * 16 +
      Math.cos((x / 1200) * Math.PI * 4) * 5,
  },
  {
    id: "boulevard",
    label: "Town Boulevard",
    direction: -1,
    scale: 0.84,
    baseSpeed: 108,
    zIndex: 20,
    roadWidth: 48,
    yAt: (x: number) =>
      476 +
      Math.sin((x / 1200) * Math.PI * 2 + 2.1) * 11,
  },
  {
    id: "expressway",
    label: "Parade Expressway",
    direction: 1,
    scale: 1.06,
    baseSpeed: 132,
    zIndex: 30,
    roadWidth: 62,
    yAt: (x: number) =>
      574 +
      Math.sin((x / 1200) * Math.PI * 2 - 0.6) * 7,
  },
];

/** Sample exact (x, y) and road slope in degrees at coordinate x along a lane. */
export function sampleLane(
  lane: RoadLane,
  x: number
): { x: number; y: number; slopeDeg: number } {
  const y = lane.yAt(x);
  const dx = 4;
  const dy = lane.yAt(x + dx) - lane.yAt(x - dx);
  const slopeRad = Math.atan2(dy, dx * 2);
  const slopeDeg = (slopeRad * 180) / Math.PI;
  return { x, y, slopeDeg };
}

/** Build a smooth SVG path string for a lane's centre line. */
export function laneSvgPath(lane: RoadLane, yOffset = 0, step = 20): string {
  const parts: string[] = [];
  for (let x = -40; x <= ROAD_VIEWBOX.w + 40; x += step) {
    const y = lane.yAt(x) + yOffset;
    parts.push(`${x === -40 ? "M" : "L"} ${x} ${y.toFixed(1)}`);
  }
  return parts.join(" ");
}

/** Map SVG viewBox coordinates into screen pixels matching preserveAspectRatio="xMidYMid slice". */
export function computeSliceTransform(containerW: number, containerH: number) {
  const scale = Math.max(
    containerW / ROAD_VIEWBOX.w,
    containerH / ROAD_VIEWBOX.h
  );
  const offsetX = (containerW - ROAD_VIEWBOX.w * scale) / 2;
  const offsetY = (containerH - ROAD_VIEWBOX.h * scale) / 2;
  return { scale, offsetX, offsetY };
}
