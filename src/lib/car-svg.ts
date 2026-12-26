/** Kid-friendly side-view vehicle templates — thick closed outlines for printing & crisp camera extraction. */

export const CAR_VIEWBOX = "0 0 460 260";

export type VehicleTemplateId =
  | "beetle"
  | "racer"
  | "bus"
  | "monster"
  | "firetruck"
  | "camper";

export type VehiclePalette = {
  body: string;
  accent: string;
  window: string;
  tire: string;
  rim: string;
  light: string;
  taillight: string;
  detail: string;
};

export type VehicleTemplate = {
  id: VehicleTemplateId;
  name: string;
  tagline: string;
  defaultDriverName: string;
  demoPalette: VehiclePalette;
};

export const VEHICLE_TEMPLATES: VehicleTemplate[] = [
  {
    id: "beetle",
    name: "Sunny Beetle",
    tagline: "Round, bubbly classic car — super easy for little hands",
    defaultDriverName: "Sunny",
    demoPalette: {
      body: "#ff6b9d",
      accent: "#ffd166",
      window: "#bae6fd",
      tire: "#334155",
      rim: "#fef08a",
      light: "#fef08a",
      taillight: "#fb7185",
      detail: "#ff9ebb",
    },
  },
  {
    id: "racer",
    name: "Turbo Racer",
    tagline: "Speedy sports car with rear wing and racing number",
    defaultDriverName: "Zoom",
    demoPalette: {
      body: "#ef4444",
      accent: "#facc15",
      window: "#93c5fd",
      tire: "#1e293b",
      rim: "#e2e8f0",
      light: "#fef08a",
      taillight: "#f97316",
      detail: "#ffffff",
    },
  },
  {
    id: "bus",
    name: "Happy School Bus",
    tagline: "Big windows for drawing passengers and drivers",
    defaultDriverName: "Bubbles",
    demoPalette: {
      body: "#fbbf24",
      accent: "#f97316",
      window: "#c7f0ff",
      tire: "#334155",
      rim: "#fde68a",
      light: "#fef9c3",
      taillight: "#ef4444",
      detail: "#ef4444",
    },
  },
  {
    id: "monster",
    name: "Monster Truck",
    tagline: "Giant chunky tires and roof adventure lights",
    defaultDriverName: "Stomper",
    demoPalette: {
      body: "#22c55e",
      accent: "#a855f7",
      window: "#bae6fd",
      tire: "#1e293b",
      rim: "#facc15",
      light: "#fef08a",
      taillight: "#f43f5e",
      detail: "#38bdf8",
    },
  },
  {
    id: "firetruck",
    name: "Fire Rescue",
    tagline: "Hero fire engine with roof ladder and siren light",
    defaultDriverName: "Blaze",
    demoPalette: {
      body: "#f43f5e",
      accent: "#fde047",
      window: "#bae6fd",
      tire: "#334155",
      rim: "#f8fafc",
      light: "#fef08a",
      taillight: "#fb923c",
      detail: "#e2e8f0",
    },
  },
  {
    id: "camper",
    name: "Adventure Camper",
    tagline: "Cozy road-trip van with surfboard on the roof",
    defaultDriverName: "Sky",
    demoPalette: {
      body: "#38bdf8",
      accent: "#fb923c",
      window: "#e0f2fe",
      tire: "#334155",
      rim: "#fef3c7",
      light: "#fef08a",
      taillight: "#fb7185",
      detail: "#34d399",
    },
  },
];

export function getVehicleTemplate(id?: string): VehicleTemplate {
  return (
    VEHICLE_TEMPLATES.find((v) => v.id === id) ?? VEHICLE_TEMPLATES[0]
  );
}

function wheelSvg(
  cx: number,
  cy: number,
  rOuter: number,
  rInner: number,
  stroke: string,
  sw: number,
  tireFill: string,
  rimFill: string,
  knobby = false
) {
  const knobs = knobby
    ? Array.from({ length: 10 }, (_, i) => {
        const a = (i * Math.PI * 2) / 10;
        const x1 = cx + Math.cos(a) * (rOuter - 2);
        const y1 = cy + Math.sin(a) * (rOuter - 2);
        const x2 = cx + Math.cos(a) * (rOuter + 7);
        const y2 = cy + Math.sin(a) * (rOuter + 7);
        return `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${stroke}" stroke-width="${Math.max(7, sw)}" stroke-linecap="round"/>`;
      }).join("")
    : "";

  return `
    ${knobs}
    <circle cx="${cx}" cy="${cy}" r="${rOuter}" fill="${tireFill}" stroke="${stroke}" stroke-width="${sw}"/>
    <circle cx="${cx}" cy="${cy}" r="${rInner}" fill="${rimFill}" stroke="${stroke}" stroke-width="${Math.max(4, sw - 2)}"/>
    <circle cx="${cx}" cy="${cy}" r="${Math.max(5, Math.round(rInner * 0.32))}" fill="${tireFill === "#ffffff" ? "#ffffff" : stroke}" stroke="${stroke}" stroke-width="3"/>
  `;
}

export function carOutlineSvg(options?: {
  template?: VehicleTemplateId;
  strokeOnly?: boolean;
  palette?: Partial<VehiclePalette>;
  fillColor?: string;
  strokeWidth?: number;
  strokeColor?: string;
  withWhitePaperBg?: boolean;
}): string {
  const tpl = getVehicleTemplate(options?.template);
  const strokeOnly = options?.strokeOnly ?? true;
  const sw = options?.strokeWidth ?? 8;
  const stroke = options?.strokeColor ?? "#271b4a";

  const p: VehiclePalette = strokeOnly
    ? {
        body: "#fffdf7",
        accent: "#fffdf7",
        window: "#fffdf7",
        tire: "#fffdf7",
        rim: "#fffdf7",
        light: "#fffdf7",
        taillight: "#fffdf7",
        detail: "#fffdf7",
      }
    : {
        ...tpl.demoPalette,
        ...(options?.fillColor ? { body: options.fillColor } : {}),
        ...(options?.palette ?? {}),
      };

  const bgRect = options?.withWhitePaperBg
    ? `<rect width="100%" height="100%" fill="#ffffff"/>`
    : "";

  let inner = "";

  switch (tpl.id) {
    case "beetle": {
      inner = `
        <!-- Main rounded beetle body -->
        <path d="M 48 186
          Q 42 152 68 134
          L 96 122
          Q 124 62 214 58
          Q 304 58 342 118
          L 392 128
          Q 418 136 420 166
          L 420 186
          Q 420 202 400 202
          L 66 202
          Q 48 202 48 186 Z"
          fill="${p.body}" stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round" stroke-linecap="round"/>
        <!-- Decorative side stripe -->
        <path d="M 62 162 L 408 162 L 414 176 L 56 176 Z"
          fill="${p.accent}" stroke="${stroke}" stroke-width="${Math.max(4, sw - 3)}" stroke-linejoin="round"/>
        <!-- Front & rear windows -->
        <path d="M 122 124 Q 144 78 210 74 L 210 124 Z"
          fill="${p.window}" stroke="${stroke}" stroke-width="${Math.max(5, sw - 2)}" stroke-linejoin="round"/>
        <path d="M 226 74 Q 288 76 322 124 L 226 124 Z"
          fill="${p.window}" stroke="${stroke}" stroke-width="${Math.max(5, sw - 2)}" stroke-linejoin="round"/>
        <!-- Door handle -->
        <rect x="234" y="138" width="26" height="9" rx="4.5" fill="${p.detail}" stroke="${stroke}" stroke-width="4"/>
        <!-- Headlight & taillight -->
        <ellipse cx="404" cy="148" rx="13" ry="11" fill="${p.light}" stroke="${stroke}" stroke-width="5"/>
        <rect x="46" y="146" width="16" height="14" rx="5" fill="${p.taillight}" stroke="${stroke}" stroke-width="5"/>
        <!-- Bumpers -->
        <rect x="34" y="182" width="26" height="16" rx="8" fill="${p.detail}" stroke="${stroke}" stroke-width="5"/>
        <rect x="404" y="182" width="28" height="16" rx="8" fill="${p.detail}" stroke="${stroke}" stroke-width="5"/>
        <!-- Wheels -->
        ${wheelSvg(134, 202, 34, 17, stroke, sw, p.tire, p.rim)}
        ${wheelSvg(334, 202, 34, 17, stroke, sw, p.tire, p.rim)}
      `;
      break;
    }

    case "racer": {
      inner = `
        <!-- Rear spoiler wing -->
        <path d="M 42 104 L 84 104 L 74 142 L 54 142 Z"
          fill="${p.accent}" stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round"/>
        <path d="M 28 96 L 98 96 Q 104 96 102 108 L 32 110 Q 24 108 28 96 Z"
          fill="${p.accent}" stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round"/>
        <!-- Sleek sports car body -->
        <path d="M 48 188
          L 48 148
          Q 50 132 72 130
          L 140 124
          Q 176 74 252 74
          Q 296 74 334 118
          L 404 132
          Q 428 138 430 166
          L 430 186
          Q 430 202 410 202
          L 64 202
          Q 48 202 48 188 Z"
          fill="${p.body}" stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round" stroke-linecap="round"/>
        <!-- Lightning racing stripe -->
        <path d="M 60 156 L 396 146 L 404 164 L 56 174 Z"
          fill="${p.accent}" stroke="${stroke}" stroke-width="5" stroke-linejoin="round"/>
        <!-- Cockpit glass -->
        <path d="M 164 122 Q 192 88 250 88 Q 284 88 312 122 Z"
          fill="${p.window}" stroke="${stroke}" stroke-width="${Math.max(5, sw - 2)}" stroke-linejoin="round"/>
        <!-- Number circle -->
        <circle cx="232" cy="160" r="21" fill="${p.detail}" stroke="${stroke}" stroke-width="5"/>
        <text x="232" y="169" text-anchor="middle" font-family="sans-serif" font-size="26" font-weight="900" fill="${stroke}">7</text>
        <!-- Headlight & tail -->
        <path d="M 392 140 L 424 146 L 422 162 L 388 156 Z" fill="${p.light}" stroke="${stroke}" stroke-width="5" stroke-linejoin="round"/>
        <rect x="44" y="146" width="14" height="16" rx="4" fill="${p.taillight}" stroke="${stroke}" stroke-width="5"/>
        <!-- Wheels -->
        ${wheelSvg(130, 202, 34, 18, stroke, sw, p.tire, p.rim)}
        ${wheelSvg(342, 202, 34, 18, stroke, sw, p.tire, p.rim)}
      `;
      break;
    }

    case "bus": {
      inner = `
        <!-- Roof beacon -->
        <rect x="206" y="42" width="44" height="18" rx="9" fill="${p.detail}" stroke="${stroke}" stroke-width="6"/>
        <!-- Bus body -->
        <path d="M 44 188
          L 44 82
          Q 44 58 72 58
          L 336 58
          Q 362 58 370 84
          L 378 118
          L 408 124
          Q 424 128 424 150
          L 424 188
          Q 424 202 406 202
          L 62 202
          Q 44 202 44 188 Z"
          fill="${p.body}" stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round"/>
        <!-- Classic side belt stripe -->
        <rect x="48" y="144" width="372" height="18" fill="${p.accent}" stroke="${stroke}" stroke-width="5"/>
        <!-- 4 Passenger windows + driver window -->
        <rect x="66" y="78" width="54" height="48" rx="10" fill="${p.window}" stroke="${stroke}" stroke-width="6"/>
        <rect x="132" y="78" width="54" height="48" rx="10" fill="${p.window}" stroke="${stroke}" stroke-width="6"/>
        <rect x="198" y="78" width="54" height="48" rx="10" fill="${p.window}" stroke="${stroke}" stroke-width="6"/>
        <rect x="264" y="78" width="54" height="48" rx="10" fill="${p.window}" stroke="${stroke}" stroke-width="6"/>
        <path d="M 330 78 L 352 78 Q 360 78 364 90 L 372 126 L 330 126 Z"
          fill="${p.window}" stroke="${stroke}" stroke-width="6" stroke-linejoin="round"/>
        <!-- Headlight & taillight -->
        <circle cx="408" cy="166" r="11" fill="${p.light}" stroke="${stroke}" stroke-width="5"/>
        <rect x="40" y="160" width="14" height="18" rx="5" fill="${p.taillight}" stroke="${stroke}" stroke-width="5"/>
        <!-- Bumpers -->
        <rect x="34" y="184" width="24" height="15" rx="6" fill="${p.rim}" stroke="${stroke}" stroke-width="5"/>
        <rect x="406" y="184" width="26" height="15" rx="6" fill="${p.rim}" stroke="${stroke}" stroke-width="5"/>
        <!-- Wheels -->
        ${wheelSvg(124, 202, 34, 16, stroke, sw, p.tire, p.rim)}
        ${wheelSvg(342, 202, 34, 16, stroke, sw, p.tire, p.rim)}
      `;
      break;
    }

    case "monster": {
      inner = `
        <!-- Roll bar & adventure lamps -->
        <path d="M 164 110 L 184 62 L 216 62" fill="none" stroke="${stroke}" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>
        <circle cx="206" cy="54" r="11" fill="${p.light}" stroke="${stroke}" stroke-width="5"/>
        <circle cx="232" cy="54" r="11" fill="${p.light}" stroke="${stroke}" stroke-width="5"/>
        <!-- Suspension struts -->
        <rect x="112" y="160" width="24" height="36" fill="${p.accent}" stroke="${stroke}" stroke-width="6"/>
        <rect x="322" y="160" width="24" height="36" fill="${p.accent}" stroke="${stroke}" stroke-width="6"/>
        <!-- Lifted pickup body -->
        <path d="M 48 164
          L 48 118
          Q 48 106 64 106
          L 182 106
          L 200 66
          Q 206 56 224 56
          L 296 56
          Q 314 56 326 74
          L 344 104
          L 402 110
          Q 420 114 420 136
          L 420 162
          Q 420 174 404 174
          L 64 174
          Q 48 174 48 164 Z"
          fill="${p.body}" stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round"/>
        <!-- Star/lightning accent panel -->
        <path d="M 60 134 L 404 134 L 408 152 L 56 152 Z"
          fill="${p.accent}" stroke="${stroke}" stroke-width="5"/>
        <!-- Cab window -->
        <path d="M 212 72 L 292 72 Q 304 72 312 84 L 326 108 L 198 108 Z"
          fill="${p.window}" stroke="${stroke}" stroke-width="6" stroke-linejoin="round"/>
        <!-- Headlight & taillight -->
        <rect x="400" y="122" width="18" height="18" rx="6" fill="${p.light}" stroke="${stroke}" stroke-width="5"/>
        <rect x="44" y="120" width="14" height="18" rx="4" fill="${p.taillight}" stroke="${stroke}" stroke-width="5"/>
        <!-- Giant knobby monster wheels -->
        ${wheelSvg(124, 194, 44, 21, stroke, sw, p.tire, p.rim, true)}
        ${wheelSvg(334, 194, 44, 21, stroke, sw, p.tire, p.rim, true)}
      `;
      break;
    }

    case "firetruck": {
      inner = `
        <!-- Roof ladder -->
        <rect x="52" y="56" width="218" height="22" rx="6" fill="${p.detail}" stroke="${stroke}" stroke-width="6"/>
        <line x1="82" y1="56" x2="82" y2="78" stroke="${stroke}" stroke-width="5"/>
        <line x1="114" y1="56" x2="114" y2="78" stroke="${stroke}" stroke-width="5"/>
        <line x1="146" y1="56" x2="146" y2="78" stroke="${stroke}" stroke-width="5"/>
        <line x1="178" y1="56" x2="178" y2="78" stroke="${stroke}" stroke-width="5"/>
        <line x1="210" y1="56" x2="210" y2="78" stroke="${stroke}" stroke-width="5"/>
        <line x1="242" y1="56" x2="242" y2="78" stroke="${stroke}" stroke-width="5"/>
        <!-- Flashing dome siren -->
        <path d="M 314 68 Q 314 42 336 42 Q 358 42 358 68 Z"
          fill="${p.accent}" stroke="${stroke}" stroke-width="6" stroke-linejoin="round"/>
        <!-- Fire truck body -->
        <path d="M 46 188
          L 46 86
          Q 46 74 62 74
          L 282 74
          L 282 68
          L 368 68
          Q 392 68 402 92
          L 418 134
          L 422 188
          Q 422 202 404 202
          L 62 202
          Q 46 202 46 188 Z"
          fill="${p.body}" stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round"/>
        <!-- Yellow safety stripe -->
        <rect x="50" y="148" width="368" height="16" fill="${p.accent}" stroke="${stroke}" stroke-width="5"/>
        <!-- Side rescue lockers -->
        <rect x="68" y="96" width="84" height="42" rx="8" fill="${p.detail}" stroke="${stroke}" stroke-width="5"/>
        <rect x="166" y="96" width="84" height="42" rx="8" fill="${p.detail}" stroke="${stroke}" stroke-width="5"/>
        <!-- Cab window -->
        <path d="M 304 86 L 368 86 Q 382 86 388 100 L 400 134 L 304 134 Z"
          fill="${p.window}" stroke="${stroke}" stroke-width="6" stroke-linejoin="round"/>
        <!-- Headlight & bumper -->
        <circle cx="408" cy="166" r="11" fill="${p.light}" stroke="${stroke}" stroke-width="5"/>
        <rect x="404" y="184" width="28" height="16" rx="7" fill="${p.detail}" stroke="${stroke}" stroke-width="5"/>
        <rect x="34" y="184" width="24" height="16" rx="7" fill="${p.detail}" stroke="${stroke}" stroke-width="5"/>
        <!-- Wheels -->
        ${wheelSvg(128, 202, 34, 17, stroke, sw, p.tire, p.rim)}
        ${wheelSvg(342, 202, 34, 17, stroke, sw, p.tire, p.rim)}
      `;
      break;
    }

    case "camper": {
      inner = `
        <!-- Roof rack & surfboard -->
        <path d="M 106 60 Q 210 34 328 54 Q 216 74 106 60 Z"
          fill="${p.detail}" stroke="${stroke}" stroke-width="6" stroke-linejoin="round"/>
        <line x1="150" y1="64" x2="150" y2="76" stroke="${stroke}" stroke-width="7" stroke-linecap="round"/>
        <line x1="274" y1="62" x2="274" y2="76" stroke="${stroke}" stroke-width="7" stroke-linecap="round"/>
        <!-- Retro camper van body -->
        <path d="M 50 186
          L 54 102
          Q 58 70 96 70
          L 336 70
          Q 374 70 390 104
          L 414 150
          Q 420 162 420 186
          Q 420 202 400 202
          L 68 202
          Q 50 202 50 186 Z"
          fill="${p.body}" stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round"/>
        <!-- Two-tone lower wave panel -->
        <path d="M 52 146 L 352 146 L 414 166 L 418 186 Q 418 198 400 198 L 68 198 Q 52 198 52 184 Z"
          fill="${p.accent}" stroke="${stroke}" stroke-width="5" stroke-linejoin="round"/>
        <!-- Windows -->
        <rect x="76" y="88" width="76" height="46" rx="12" fill="${p.window}" stroke="${stroke}" stroke-width="6"/>
        <rect x="166" y="88" width="76" height="46" rx="12" fill="${p.window}" stroke="${stroke}" stroke-width="6"/>
        <path d="M 256 88 L 336 88 Q 358 88 370 108 L 382 134 L 256 134 Z"
          fill="${p.window}" stroke="${stroke}" stroke-width="6" stroke-linejoin="round"/>
        <!-- Headlight & taillight -->
        <circle cx="404" cy="166" r="12" fill="${p.light}" stroke="${stroke}" stroke-width="5"/>
        <rect x="44" y="156" width="14" height="18" rx="5" fill="${p.taillight}" stroke="${stroke}" stroke-width="5"/>
        <!-- Bumpers -->
        <rect x="36" y="184" width="26" height="15" rx="7" fill="${p.rim}" stroke="${stroke}" stroke-width="5"/>
        <rect x="404" y="184" width="28" height="15" rx="7" fill="${p.rim}" stroke="${stroke}" stroke-width="5"/>
        <!-- Wheels -->
        ${wheelSvg(134, 202, 34, 17, stroke, sw, p.tire, p.rim)}
        ${wheelSvg(334, 202, 34, 17, stroke, sw, p.tire, p.rim)}
      `;
      break;
    }
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${CAR_VIEWBOX}" width="460" height="260">${bgRect}<g>${inner}</g></svg>`;
}
