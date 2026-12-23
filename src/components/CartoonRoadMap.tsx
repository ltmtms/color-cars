import {
  ROAD_LANES,
  ROAD_VIEWBOX,
  laneSvgPath,
  type SkyTheme,
} from "@/lib/road-paths";

const SKY_PALETTES: Record<
  SkyTheme,
  {
    skyTop: string;
    skyMid: string;
    skyBot: string;
    hillFar: string;
    hillMid: string;
    hillNear: string;
    grassFront: string;
    roadFill: string;
    roadEdge: string;
    dash: string;
    windowGlow: string;
    cloudFill: string;
    cloudOpacity: number;
  }
> = {
  day: {
    skyTop: "#6ec6ff",
    skyMid: "#b8e8ff",
    skyBot: "#fef3c7",
    hillFar: "#86d59d",
    hillMid: "#62c37a",
    hillNear: "#4ab064",
    grassFront: "#3ca056",
    roadFill: "#525b6b",
    roadEdge: "#cbd5e1",
    dash: "#fde047",
    windowGlow: "#bae6fd",
    cloudFill: "#ffffff",
    cloudOpacity: 0.92,
  },
  sunset: {
    skyTop: "#4f46e5",
    skyMid: "#fb7185",
    skyBot: "#fde68a",
    hillFar: "#84a98c",
    hillMid: "#52796f",
    hillNear: "#3c6e5b",
    grassFront: "#2f5d4b",
    roadFill: "#434957",
    roadEdge: "#e2b8a3",
    dash: "#fef08a",
    windowGlow: "#fde047",
    cloudFill: "#fed7aa",
    cloudOpacity: 0.78,
  },
  night: {
    skyTop: "#0f172a",
    skyMid: "#1e293b",
    skyBot: "#312e81",
    hillFar: "#1e3a4c",
    hillMid: "#1b4332",
    hillNear: "#143829",
    grassFront: "#0f2b1f",
    roadFill: "#2b3240",
    roadEdge: "#475569",
    dash: "#facc15",
    windowGlow: "#fde047",
    cloudFill: "#475569",
    cloudOpacity: 0.35,
  },
};

const STARS = [
  { x: 90, y: 48, r: 2.2 },
  { x: 185, y: 84, r: 1.8 },
  { x: 260, y: 38, r: 2.6 },
  { x: 380, y: 74, r: 1.7 },
  { x: 470, y: 42, r: 2.4 },
  { x: 560, y: 92, r: 1.6 },
  { x: 640, y: 52, r: 2.2 },
  { x: 750, y: 36, r: 2.8 },
  { x: 845, y: 86, r: 1.8 },
  { x: 960, y: 44, r: 2.3 },
  { x: 1080, y: 72, r: 2.0 },
  { x: 1140, y: 34, r: 1.6 },
];

function Tree({
  x,
  y,
  scale = 1,
  variant = "round",
  theme,
}: {
  x: number;
  y: number;
  scale?: number;
  variant?: "round" | "pine";
  theme: SkyTheme;
}) {
  const leafDark =
    theme === "night" ? "#14532d" : theme === "sunset" ? "#2f6f4e" : "#22a055";
  const leafLight =
    theme === "night" ? "#166534" : theme === "sunset" ? "#4f9a69" : "#4ade80";
  const trunk = theme === "night" ? "#451a03" : "#92400e";

  return (
    <g transform={`translate(${x}, ${y}) scale(${scale})`}>
      <rect x="-5" y="-22" width="10" height="26" rx="3" fill={trunk} />
      {variant === "round" ? (
        <>
          <circle cx="0" cy="-38" r="22" fill={leafDark} />
          <circle cx="-11" cy="-32" r="14" fill={leafLight} />
          <circle cx="11" cy="-34" r="13" fill={leafLight} />
        </>
      ) : (
        <>
          <polygon points="0,-66 -22,-22 22,-22" fill={leafDark} />
          <polygon points="0,-54 -17,-18 17,-18" fill={leafLight} />
        </>
      )}
    </g>
  );
}

function Cottage({
  x,
  y,
  scale = 1,
  wall,
  roof,
  windowGlow,
}: {
  x: number;
  y: number;
  scale?: number;
  wall: string;
  roof: string;
  windowGlow: string;
}) {
  return (
    <g transform={`translate(${x}, ${y}) scale(${scale})`}>
      <rect x="-32" y="-36" width="64" height="40" rx="4" fill={wall} stroke="#1e293b" strokeWidth="2.5" />
      <polygon points="-38,-34 0,-64 38,-34" fill={roof} stroke="#1e293b" strokeWidth="2.5" strokeLinejoin="round" />
      <rect x="14" y="-58" width="9" height="16" fill="#cbd5e1" stroke="#1e293b" strokeWidth="2" />
      <rect x="-8" y="-18" width="16" height="22" rx="3" fill="#92400e" stroke="#1e293b" strokeWidth="2" />
      <rect x="-25" y="-27" width="13" height="13" rx="2.5" fill={windowGlow} stroke="#1e293b" strokeWidth="2" />
      <rect x="12" y="-27" width="13" height="13" rx="2.5" fill={windowGlow} stroke="#1e293b" strokeWidth="2" />
    </g>
  );
}

export function CartoonRoadMap({ theme = "day" }: { theme?: SkyTheme }) {
  const pal = SKY_PALETTES[theme];

  return (
    <svg
      viewBox={`0 0 ${ROAD_VIEWBOX.w} ${ROAD_VIEWBOX.h}`}
      className="absolute inset-0 h-full w-full select-none pointer-events-none"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden
    >
      <defs>
        <linearGradient id={`sky-${theme}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={pal.skyTop} />
          <stop offset="62%" stopColor={pal.skyMid} />
          <stop offset="100%" stopColor={pal.skyBot} />
        </linearGradient>
        <radialGradient id="sun-glow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#fef08a" stopOpacity="0.95" />
          <stop offset="60%" stopColor="#fde047" stopOpacity="0.35" />
          <stop offset="100%" stopColor="#fde047" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="lamp-glow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#fef08a" stopOpacity="0.7" />
          <stop offset="100%" stopColor="#fef08a" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Sky Backdrop */}
      <rect width={ROAD_VIEWBOX.w} height={ROAD_VIEWBOX.h} fill={`url(#sky-${theme})`} />

      {/* Night Stars & Crescent Moon */}
      {theme === "night" && (
        <g>
          {STARS.map((s, i) => (
            <circle
              key={i}
              cx={s.x}
              cy={s.y}
              r={s.r}
              fill="#fef9c3"
              opacity={0.7 + (i % 3) * 0.1}
            >
              <animate
                attributeName="opacity"
                values="0.35;1;0.35"
                dur={`${2.2 + (i % 4) * 0.8}s`}
                repeatCount="indefinite"
              />
            </circle>
          ))}
          <g transform="translate(1030, 96)">
            <circle cx="0" cy="0" r="34" fill="#fef08a" />
            <circle cx="14" cy="-8" r="30" fill={pal.skyTop} />
          </g>
        </g>
      )}

      {/* Day / Sunset Sun */}
      {theme !== "night" && (
        <g transform={theme === "sunset" ? "translate(960, 220)" : "translate(1030, 98)"}>
          <circle cx="0" cy="0" r="88" fill="url(#sun-glow)" />
          <circle
            cx="0"
            cy="0"
            r={theme === "sunset" ? 44 : 36}
            fill={theme === "sunset" ? "#fb923c" : "#fde047"}
          />
        </g>
      )}

      {/* Drifting Cartoon Clouds */}
      <g fill={pal.cloudFill} opacity={pal.cloudOpacity}>
        <g className="showcase-cloud-slow">
          <ellipse cx="190" cy="96" rx="46" ry="20" />
          <ellipse cx="222" cy="88" rx="34" ry="22" />
          <ellipse cx="164" cy="92" rx="28" ry="17" />
        </g>
        <g className="showcase-cloud-med">
          <ellipse cx="640" cy="76" rx="54" ry="22" />
          <ellipse cx="680" cy="68" rx="38" ry="24" />
          <ellipse cx="606" cy="74" rx="30" ry="18" />
        </g>
        <g className="showcase-cloud-fast">
          <ellipse cx="920" cy="134" rx="38" ry="16" />
          <ellipse cx="948" cy="128" rx="28" ry="17" />
        </g>
      </g>

      {/* Playful Floating Hot Air Balloon */}
      <g className="showcase-balloon" transform="translate(360, 128)">
        <line x1="-8" y1="24" x2="-6" y2="38" stroke="#78350f" strokeWidth="1.8" />
        <line x1="8" y1="24" x2="6" y2="38" stroke="#78350f" strokeWidth="1.8" />
        <rect x="-9" y="36" width="18" height="12" rx="3" fill="#b45309" stroke="#1e293b" strokeWidth="1.8" />
        <path
          d="M 0 -28 C 22 -28 28 -4 14 20 L -14 20 C -28 -4 -22 -28 0 -28 Z"
          fill="#fb7185"
          stroke="#1e293b"
          strokeWidth="2"
        />
        <path
          d="M 0 -28 C 10 -26 12 -4 6 20 L -6 20 C -12 -4 -10 -26 0 -28 Z"
          fill="#fde047"
          stroke="#1e293b"
          strokeWidth="1.6"
        />
      </g>

      {/* Distant Rolling Mountain Hills */}
      <path
        d="M -20 360 Q 170 215 390 295 T 820 265 T 1240 310 L 1240 640 L -20 640 Z"
        fill={pal.hillFar}
      />

      {/* Spinning Windmill on Distant Hill */}
      <g transform="translate(830, 268)">
        <polygon points="-14,0 -8,-48 8,-48 14,0" fill="#fef3c7" stroke="#1e293b" strokeWidth="2.2" />
        <circle cx="0" cy="-46" r="10" fill="#ef4444" stroke="#1e293b" strokeWidth="2" />
        <g transform="translate(0, -46)">
          <g>
            <animateTransform
              attributeName="transform"
              type="rotate"
              from="0"
              to="360"
              dur="14s"
              repeatCount="indefinite"
            />
            <rect x="-3" y="-36" width="6" height="72" rx="3" fill="#fde68a" stroke="#1e293b" strokeWidth="1.8" />
            <rect x="-36" y="-3" width="72" height="6" rx="3" fill="#fde68a" stroke="#1e293b" strokeWidth="1.8" />
          </g>
        </g>
      </g>

      {/* Midground Rolling Hills */}
      <path
        d="M -20 390 Q 250 290 540 340 T 1060 322 T 1240 360 L 1240 640 L -20 640 Z"
        fill={pal.hillMid}
      />

      {/* Cozy Storybook Village & Trees behind Hillside Road */}
      <Tree x={95} y={340} scale={0.8} variant="pine" theme={theme} />
      <Tree x={135} y={336} scale={0.68} variant="round" theme={theme} />
      <Cottage x={235} y={338} scale={0.85} wall="#fff7ed" roof="#f43f5e" windowGlow={pal.windowGlow} />
      <Cottage x={320} y={342} scale={0.76} wall="#fef9c3" roof="#3b82f6" windowGlow={pal.windowGlow} />
      <Tree x={410} y={346} scale={0.75} variant="round" theme={theme} />
      <Tree x={645} y={342} scale={0.82} variant="pine" theme={theme} />
      <Cottage x={735} y={345} scale={0.82} wall="#fce7f3" roof="#fb923c" windowGlow={pal.windowGlow} />
      <Tree x={955} y={336} scale={0.88} variant="round" theme={theme} />
      <Tree x={1020} y={344} scale={0.72} variant="pine" theme={theme} />
      <Cottage x={1110} y={352} scale={0.8} wall="#e0f2fe" roof="#ef4444" windowGlow={pal.windowGlow} />

      {/* LANE 1: Upper Hillside Road */}
      <g>
        <path
          d={laneSvgPath(ROAD_LANES[0], -10)}
          fill="none"
          stroke={pal.roadEdge}
          strokeWidth={ROAD_LANES[0].roadWidth + 8}
          strokeLinecap="round"
        />
        <path
          d={laneSvgPath(ROAD_LANES[0], -10)}
          fill="none"
          stroke={pal.roadFill}
          strokeWidth={ROAD_LANES[0].roadWidth}
          strokeLinecap="round"
        />
        <path
          d={laneSvgPath(ROAD_LANES[0], -10)}
          fill="none"
          stroke={pal.dash}
          strokeWidth={3}
          strokeDasharray="16 18"
          strokeLinecap="round"
        />
      </g>

      {/* Meadow band between Lane 1 and Lane 2 */}
      <path
        d="M -20 426 Q 320 400 620 416 T 1240 414 L 1240 640 L -20 640 Z"
        fill={pal.hillNear}
      />

      {/* Midground Trees & Street Lamps along Town Boulevard */}
      <Tree x={75} y={448} scale={0.95} variant="round" theme={theme} />
      <Tree x={495} y={446} scale={0.92} variant="pine" theme={theme} />
      <Tree x={885} y={442} scale={1.0} variant="round" theme={theme} />
      <Tree x={1145} y={448} scale={0.95} variant="pine" theme={theme} />

      {[240, 620, 995].map((lx) => (
        <g key={lx} transform={`translate(${lx}, 442)`}>
          <rect x="-2.5" y="-44" width="5" height="44" fill="#334155" />
          <path d="M 0 -44 Q 10 -48 16 -40" fill="none" stroke="#334155" strokeWidth="4" strokeLinecap="round" />
          {theme !== "day" && <circle cx="16" cy="-36" r="24" fill="url(#lamp-glow)" />}
          <circle cx="16" cy="-38" r="5" fill={theme === "day" ? "#fef9c3" : "#fde047"} stroke="#334155" strokeWidth="1.5" />
        </g>
      ))}

      {/* LANE 2: Town Boulevard */}
      <g>
        <path
          d={laneSvgPath(ROAD_LANES[1], -14)}
          fill="none"
          stroke={pal.roadEdge}
          strokeWidth={ROAD_LANES[1].roadWidth + 10}
          strokeLinecap="round"
        />
        <path
          d={laneSvgPath(ROAD_LANES[1], -14)}
          fill="none"
          stroke={pal.roadFill}
          strokeWidth={ROAD_LANES[1].roadWidth}
          strokeLinecap="round"
        />
        <path
          d={laneSvgPath(ROAD_LANES[1], -14)}
          fill="none"
          stroke="#ffffff"
          strokeOpacity="0.85"
          strokeWidth={3.5}
          strokeDasharray="22 22"
          strokeLinecap="round"
        />
      </g>

      {/* Grassy Median with Little Wildflowers between Lane 2 & Lane 3 */}
      <path
        d="M -20 518 Q 300 502 640 516 T 1240 512 L 1240 640 L -20 640 Z"
        fill={pal.grassFront}
      />

      {[140, 310, 465, 760, 910, 1075].map((fx, i) => (
        <g key={fx} transform={`translate(${fx}, ${522 + (i % 2) * 5})`}>
          <circle cx="0" cy="0" r="4.5" fill={i % 3 === 0 ? "#fde047" : i % 3 === 1 ? "#fb7185" : "#f8fafc"} />
          <circle cx="9" cy="4" r="3.5" fill={i % 2 === 0 ? "#f472b6" : "#38bdf8"} />
        </g>
      ))}

      {/* LANE 3: Foreground Parade Expressway */}
      <g>
        <path
          d={laneSvgPath(ROAD_LANES[2], -18)}
          fill="none"
          stroke={pal.roadEdge}
          strokeWidth={ROAD_LANES[2].roadWidth + 12}
          strokeLinecap="round"
        />
        <path
          d={laneSvgPath(ROAD_LANES[2], -18)}
          fill="none"
          stroke={pal.roadFill}
          strokeWidth={ROAD_LANES[2].roadWidth}
          strokeLinecap="round"
        />
        <path
          d={laneSvgPath(ROAD_LANES[2], -18)}
          fill="none"
          stroke={pal.dash}
          strokeWidth={4.5}
          strokeDasharray="28 24"
          strokeLinecap="round"
        />
      </g>

      {/* Foreground grassy verge at bottom */}
      <rect x="0" y="612" width={ROAD_VIEWBOX.w} height="34" fill={pal.grassFront} />
    </svg>
  );
}
