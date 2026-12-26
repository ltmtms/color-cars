"use client";

import { useMemo, useState } from "react";
import {
  VEHICLE_TEMPLATES,
  carOutlineSvg,
  getVehicleTemplate,
  type VehiclePalette,
  type VehicleTemplateId,
} from "@/lib/car-svg";
import { renderDemoCarCutoutBlob } from "@/lib/canvas-extract";
import { addGalleryCar } from "@/lib/gallery-client";

export type DemoCarConfig = {
  templateId: VehicleTemplateId;
  palette: VehiclePalette;
  driverName: string;
};

type PaintZone = "body" | "accent" | "window" | "rim" | "light" | "detail";

const PAINT_ZONES: { id: PaintZone; label: string }[] = [
  { id: "body", label: "Car Body" },
  { id: "accent", label: "Stripe" },
  { id: "window", label: "Windows" },
  { id: "rim", label: "Wheel Rims" },
  { id: "light", label: "Headlights" },
  { id: "detail", label: "Details" },
];

const CRAYON_BOX: { name: string; hex: string }[] = [
  { name: "Watermelon", hex: "#ff4d73" },
  { name: "Tangerine", hex: "#fb7124" },
  { name: "Marigold", hex: "#ffb703" },
  { name: "Lemon Pop", hex: "#fde047" },
  { name: "Lime Zest", hex: "#84cc16" },
  { name: "Meadow", hex: "#10b981" },
  { name: "Mint", hex: "#2dd4bf" },
  { name: "Lagoon", hex: "#00a8e8" },
  { name: "Sky Splash", hex: "#7dd3fc" },
  { name: "Cobalt", hex: "#3b82f6" },
  { name: "Grape", hex: "#a855f7" },
  { name: "Bubblegum", hex: "#f472b6" },
];

const COLOR_PRESETS: {
  id: string;
  label: string;
  swatch: string;
  palette: Partial<VehiclePalette>;
}[] = [
  {
    id: "berry",
    label: "Berry Pop",
    swatch: "#ff4d73",
    palette: {
      body: "#ff4d73",
      accent: "#ffd166",
      window: "#bae6fd",
      tire: "#3b3363",
      rim: "#fde047",
      light: "#fef08a",
      taillight: "#fb7124",
      detail: "#ff9ebb",
    },
  },
  {
    id: "tropical",
    label: "Mango Fizz",
    swatch: "#fb7124",
    palette: {
      body: "#fb7124",
      accent: "#fde047",
      window: "#c7f9ff",
      tire: "#3b3363",
      rim: "#fef08a",
      light: "#fef9c3",
      taillight: "#ff4d73",
      detail: "#2dd4bf",
    },
  },
  {
    id: "ocean",
    label: "Lagoon Splash",
    swatch: "#00a8e8",
    palette: {
      body: "#00a8e8",
      accent: "#ffb703",
      window: "#e0f7ff",
      tire: "#312e63",
      rim: "#fde68a",
      light: "#fef08a",
      taillight: "#ff4d73",
      detail: "#34d399",
    },
  },
  {
    id: "mint",
    label: "Mint Turbo",
    swatch: "#10b981",
    palette: {
      body: "#10b981",
      accent: "#f472b6",
      window: "#d8f3ff",
      tire: "#332c5c",
      rim: "#fde047",
      light: "#fef08a",
      taillight: "#fb7124",
      detail: "#7dd3fc",
    },
  },
  {
    id: "sunshine",
    label: "Sunny Gold",
    swatch: "#ffb703",
    palette: {
      body: "#ffb703",
      accent: "#ff4d73",
      window: "#c8f2ff",
      tire: "#332c5c",
      rim: "#ffe4b5",
      light: "#fef9c3",
      taillight: "#fb7124",
      detail: "#38bdf8",
    },
  },
  {
    id: "candy",
    label: "Candy Dream",
    swatch: "#f472b6",
    palette: {
      body: "#f472b6",
      accent: "#2dd4bf",
      window: "#fef9c3",
      tire: "#3a2d66",
      rim: "#bae6fd",
      light: "#fef08a",
      taillight: "#ff4d73",
      detail: "#ffb703",
    },
  },
];

export function DemoCarWorkshop({
  initialTemplateId = "beetle",
  onSendToScanner,
  onLaunchedToRoad,
  onSkipToRealScan,
}: {
  initialTemplateId?: VehicleTemplateId;
  onSendToScanner?: (config: DemoCarConfig) => void;
  onLaunchedToRoad?: (driverName: string) => void;
  onSkipToRealScan?: () => void;
}) {
  const [templateId, setTemplateId] = useState<VehicleTemplateId>(initialTemplateId);
  const [palette, setPalette] = useState<VehiclePalette>(() => ({
    ...getVehicleTemplate(initialTemplateId).demoPalette,
    tire: "#372f63",
  }));
  const [activeZone, setActiveZone] = useState<PaintZone>("body");
  const [driverName, setDriverName] = useState(
    () => `${getVehicleTemplate(initialTemplateId).defaultDriverName} Express`
  );
  const [launching, setLaunching] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const activeTemplate = getVehicleTemplate(templateId);

  const previewSvg = useMemo(
    () =>
      carOutlineSvg({
        template: templateId,
        strokeOnly: false,
        strokeWidth: 9,
        palette,
      }),
    [templateId, palette]
  );

  const selectVehicle = (id: VehicleTemplateId) => {
    const tpl = getVehicleTemplate(id);
    setTemplateId(id);
    setPalette({ ...tpl.demoPalette, tire: "#372f63" });
    setDriverName(`${tpl.defaultDriverName} Express`);
    setStatusMessage(null);
  };

  const handleLaunchDirect = async () => {
    setLaunching(true);
    setStatusMessage(null);
    try {
      const blob = await renderDemoCarCutoutBlob({ templateId, palette });
      const finalName = driverName.trim() || `${activeTemplate.defaultDriverName} Demo`;
      await addGalleryCar(blob, finalName);
      setStatusMessage(`${finalName} is now cruising on the Road Parade!`);
      onLaunchedToRoad?.(finalName);
    } catch {
      setStatusMessage("Oops! Could not launch the demo car. Please try again.");
    } finally {
      setLaunching(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Step-by-Step Instructions Banner for Real Paper Colouring */}
      <div className="studio-card-coral rounded-3xl p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <span className="inline-block rounded-full bg-[#ff4d73] text-[#fffdf5] text-xs font-extrabold uppercase tracking-wider px-3 py-1 mb-1.5">
              Step 2 · Colouring Guide
            </span>
            <h2 className="text-xl sm:text-2xl font-bold text-[#271b4a]">
              Colour on Paper — or Paint a Demo Car Right Here!
            </h2>
          </div>
          {onSkipToRealScan && (
            <button
              id="already-colored-paper-btn"
              type="button"
              onClick={onSkipToRealScan}
              className="rounded-2xl bg-[#00a8e8] hover:bg-[#0090c8] text-[#fffdf5] font-extrabold text-sm px-5 py-2.5 shadow-[0_3px_0_#0369a1] active:translate-y-0.5 transition cursor-pointer"
            >
              Already Coloured Paper? Go to Step 3 →
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {[
            {
              num: "2A",
              title: "Use Bright Crayons or Markers",
              text: "Bold reds, blues, yellows, and greens show up super vividly on the cartoon highway.",
              badgeBg: "bg-[#ffb703] text-[#271b4a]",
              cardBg: "bg-[#fff8e1] border-[#ffd670]",
            },
            {
              num: "2B",
              title: "Keep the Outer Border Clean",
              text: "Colour inside the thick car lines and leave the outer paper margin clean so the scanner cuts cleanly.",
              badgeBg: "bg-[#ff4d73] text-[#fffdf5]",
              cardBg: "bg-[#fff0f4] border-[#ffb8ca]",
            },
            {
              num: "2C",
              title: "No Printer? Use the Demo Car!",
              text: "Paint the interactive Demo Car below and send it straight to the Scanner or onto the Road.",
              badgeBg: "bg-[#00a8e8] text-[#fffdf5]",
              cardBg: "bg-[#eaf8ff] border-[#96ddff]",
            },
          ].map((tip) => (
            <div
              key={tip.num}
              className={`rounded-2xl border-2 p-4 ${tip.cardBg}`}
            >
              <span
                className={`inline-block rounded-xl px-2.5 py-0.5 text-xs font-extrabold mb-2 ${tip.badgeBg}`}
              >
                Tip {tip.num}
              </span>
              <h3 className="text-sm font-extrabold text-[#271b4a] mb-1">
                {tip.title}
              </h3>
              <p className="text-xs text-[#5a4b82] leading-relaxed">{tip.text}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Interactive Demo Car Studio */}
      <div className="studio-card rounded-3xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-lg sm:text-xl font-bold text-[#271b4a]">
              Interactive Demo Car Painter
            </h3>
            <p className="text-xs sm:text-sm text-[#5a4b82]">
              Pick a vehicle, splash on bright crayon colours, and test the scanner or launch onto the road!
            </p>
          </div>
          <span className="rounded-full bg-[#ffe699] text-[#7c3d00] text-xs font-extrabold px-3.5 py-1 border border-[#f5c242]">
            Demo Car Ready · No Printer Needed
          </span>
        </div>

        {/* Vehicle selector */}
        <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
          {VEHICLE_TEMPLATES.map((tpl) => {
            const active = tpl.id === templateId;
            const thumb = carOutlineSvg({
              template: tpl.id,
              strokeOnly: false,
              strokeWidth: 9,
            });
            return (
              <button
                key={tpl.id}
                id={`demo-vehicle-${tpl.id}`}
                type="button"
                onClick={() => selectVehicle(tpl.id)}
                className={`rounded-2xl p-2 text-center border-2 transition cursor-pointer ${
                  active
                    ? "bg-[#ffe8b3] border-[#fb7124] shadow-md -translate-y-0.5"
                    : "bg-[#fffdf6] border-[#ffdca8] hover:border-[#ff8fa3] hover:bg-[#fff2f6]"
                }`}
              >
                <div
                  className="w-full aspect-[460/260] flex items-center justify-center [&>svg]:w-full [&>svg]:h-full"
                  dangerouslySetInnerHTML={{ __html: thumb }}
                />
                <span className="mt-1 block text-[11px] font-extrabold text-[#271b4a] truncate">
                  {tpl.name}
                </span>
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Live Demo Car Stage */}
          <div className="lg:col-span-7 space-y-3">
            <div className="relative rounded-3xl overflow-hidden border-4 border-[#ffd166] bg-gradient-to-b from-[#9ce0ff] via-[#dff6ff] to-[#8be0a4] p-6 sm:p-8 shadow-inner">
              {/* Decorative sun & clouds */}
              <div
                aria-hidden
                className="pointer-events-none absolute top-4 right-5 w-11 h-11 rounded-full bg-[#fde047] shadow-[0_0_24px_#fde047]"
              />
              <div className="relative mx-auto max-w-md py-3">
                <div
                  className="[&>svg]:w-full [&>svg]:h-auto drop-shadow-[0_10px_12px_rgba(39,27,74,0.22)] animate-[bounce-gentle_2.2s_ease-in-out_infinite]"
                  dangerouslySetInnerHTML={{ __html: previewSvg }}
                />
              </div>
              {/* Cartoon road strip under demo car */}
              <div className="mt-2 h-3 rounded-full bg-[#4a4e73] relative overflow-hidden">
                <div className="absolute inset-x-3 top-1/2 -translate-y-1/2 border-t-2 border-dashed border-[#fde047]" />
              </div>
            </div>

            {/* Quick colour themes */}
            <div>
              <p className="text-xs font-extrabold uppercase tracking-wider text-[#6c5b96] mb-2">
                1-Click Colour Combos
              </p>
              <div className="flex flex-wrap gap-2">
                {COLOR_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    id={`demo-preset-${preset.id}`}
                    type="button"
                    onClick={() =>
                      setPalette((prev) => ({ ...prev, ...preset.palette }))
                    }
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#fffdf6] hover:bg-[#fff0c2] border-2 border-[#ffd699] px-3 py-1.5 text-xs font-extrabold text-[#271b4a] transition cursor-pointer"
                  >
                    <span
                      className="w-3.5 h-3.5 rounded-full border border-[#271b4a]/20"
                      style={{ backgroundColor: preset.swatch }}
                    />
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Crayon Box & Driver Name */}
          <div className="lg:col-span-5 rounded-3xl bg-[#fff4e6] border-2 border-[#ffd199] p-4 sm:p-5 space-y-4">
            <div>
              <p className="text-xs font-extrabold uppercase tracking-wider text-[#9a4604] mb-2">
                1. Pick a Car Part to Paint
              </p>
              <div className="flex flex-wrap gap-1.5">
                {PAINT_ZONES.map((z) => {
                  const isActive = activeZone === z.id;
                  return (
                    <button
                      key={z.id}
                      id={`demo-zone-${z.id}`}
                      type="button"
                      onClick={() => setActiveZone(z.id)}
                      className={`rounded-full px-3 py-1.5 text-xs font-extrabold transition cursor-pointer flex items-center gap-1.5 ${
                        isActive
                          ? "bg-[#ff4d73] text-[#fffdf5] shadow-sm"
                          : "bg-[#fffdf6] text-[#4c3d75] border border-[#ffd199] hover:bg-[#ffe8cc]"
                      }`}
                    >
                      <span
                        className="w-3 h-3 rounded-full border border-[#271b4a]/25"
                        style={{ backgroundColor: palette[z.id] }}
                      />
                      {z.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <p className="text-xs font-extrabold uppercase tracking-wider text-[#9a4604] mb-2">
                2. Tap a Crayon Colour
              </p>
              <div className="grid grid-cols-6 gap-2">
                {CRAYON_BOX.map((c) => {
                  const selected = palette[activeZone] === c.hex;
                  return (
                    <button
                      key={c.hex}
                      type="button"
                      title={c.name}
                      aria-label={`Paint ${activeZone} ${c.name}`}
                      onClick={() =>
                        setPalette((prev) => ({ ...prev, [activeZone]: c.hex }))
                      }
                      className={`h-9 rounded-xl border-2 transition cursor-pointer ${
                        selected
                          ? "scale-110 border-[#271b4a] ring-2 ring-[#ffb703]"
                          : "border-[#fffdf6] hover:scale-105 shadow-sm"
                      }`}
                      style={{ backgroundColor: c.hex }}
                    />
                  );
                })}
              </div>
            </div>

            <div>
              <label
                htmlFor="demo-driver-name"
                className="block text-xs font-extrabold uppercase tracking-wider text-[#9a4604] mb-1.5"
              >
                3. Name Your Demo Car
              </label>
              <input
                id="demo-driver-name"
                type="text"
                maxLength={32}
                value={driverName}
                onChange={(e) => setDriverName(e.target.value)}
                placeholder="e.g. Sunny Express"
                className="w-full rounded-2xl border-2 border-[#ffc680] bg-[#fffdf7] focus:border-[#ff4d73] focus:outline-none px-4 py-2.5 text-sm font-extrabold text-[#271b4a]"
              />
            </div>

            {statusMessage && (
              <div className="rounded-2xl bg-[#dcfce7] border-2 border-[#6ee7b7] px-3.5 py-2.5 text-xs font-extrabold text-[#065f46]">
                {statusMessage}
              </div>
            )}

            <div className="space-y-2.5 pt-1">
              {onSendToScanner && (
                <button
                  id="send-demo-to-scanner-btn"
                  type="button"
                  onClick={() =>
                    onSendToScanner({
                      templateId,
                      palette,
                      driverName:
                        driverName.trim() || `${activeTemplate.defaultDriverName} Demo`,
                    })
                  }
                  className="w-full rounded-2xl bg-[#00a8e8] hover:bg-[#0091c9] text-[#fffdf5] font-extrabold text-sm py-3.5 px-4 shadow-[0_4px_0_#0369a1] active:translate-y-0.5 transition cursor-pointer"
                >
                  Test This Demo Car in Step 3 Scanner →
                </button>
              )}
              <button
                id="launch-demo-to-road-btn"
                type="button"
                disabled={launching}
                onClick={handleLaunchDirect}
                className="w-full rounded-2xl bg-[#10b981] hover:bg-[#059669] text-[#fffdf5] font-extrabold text-sm py-3.5 px-4 shadow-[0_4px_0_#047857] active:translate-y-0.5 disabled:opacity-50 transition cursor-pointer"
              >
                {launching
                  ? "Launching Demo Car…"
                  : "Launch Demo Car Straight to Road Parade!"}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
