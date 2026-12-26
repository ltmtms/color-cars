"use client";

import { useMemo, useState } from "react";
import {
  VEHICLE_TEMPLATES,
  carOutlineSvg,
  type VehicleTemplate,
  type VehicleTemplateId,
} from "@/lib/car-svg";
import { ScanQr } from "@/components/ScanQr";

type LayoutMode = "single" | "double" | "pack";

function PrintablePage({
  template,
  doubleMode,
}: {
  template: VehicleTemplate;
  doubleMode: boolean;
}) {
  const svg = useMemo(
    () =>
      carOutlineSvg({
        template: template.id,
        strokeOnly: true,
        strokeWidth: 9,
        strokeColor: "#271b4a",
      }),
    [template.id]
  );

  return (
    <section
      className="print-page bg-[#fffef9] rounded-3xl shadow-xl border-4 border-[#ffd166] p-6 sm:p-10 mb-8 print:bg-white print:shadow-none print:border-0 print:rounded-none print:p-4 print:mb-0 break-after-page"
      aria-label={`Printable ${template.name} colouring sheet`}
    >
      {/* Sheet header (outside scanning zone) */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b-2 border-dashed border-[#ffb703]/60 pb-4 mb-6">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2">
            <span className="inline-block rounded-full bg-[#ff4d73] text-[#fffdf5] px-3 py-0.5 text-xs font-extrabold uppercase tracking-wider">
              Colour-a-Car
            </span>
            <h2 className="text-xl sm:text-2xl font-extrabold text-[#271b4a]">
              {template.name}
            </h2>
          </div>
          <p className="text-sm text-[#5a4b82]">
            Colour inside the thick lines with bright crayons or markers, then scan!
          </p>
          <p className="pt-1 text-sm font-bold text-[#3f316b]">
            Driver&apos;s Name:{" "}
            <span className="inline-block w-48 border-b-2 border-[#fb7124]/60 align-baseline" />
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <ScanQr size={88} />
          <div className="text-xs text-[#5a4b82] max-w-[7.5rem] leading-snug">
            <p className="font-extrabold text-[#0077b6]">Scan to drive!</p>
            <p>Point phone camera at QR to open scanner.</p>
          </div>
        </div>
      </div>

      {/* Clean scanning zone with colourful corner guides */}
      {doubleMode ? (
        <div className="space-y-6">
          {[0, 1].map((idx) => (
            <div
              key={idx}
              className="relative rounded-2xl bg-[#fffef9] print:bg-white px-6 py-5 border-2 border-dashed border-[#9ee0ff]"
            >
              <CornerGuides />
              <div
                className="mx-auto max-w-md [&>svg]:w-full [&>svg]:h-auto"
                dangerouslySetInnerHTML={{ __html: svg }}
              />
            </div>
          ))}
        </div>
      ) : (
        <div className="relative rounded-2xl bg-[#fffef9] print:bg-white px-6 py-10 sm:px-12 sm:py-14 my-4 border-2 border-dashed border-[#9ee0ff]/70 print:border-0">
          <CornerGuides />
          <div
            className="mx-auto max-w-2xl [&>svg]:w-full [&>svg]:h-auto"
            dangerouslySetInnerHTML={{ __html: svg }}
          />
        </div>
      )}

      <div className="mt-6 pt-3 border-t border-[#ffe0a3] flex items-center justify-between text-[11px] text-[#6c5b96]">
        <span>Tip: Keep the outer margin around your car clean for the best camera scan.</span>
        <span className="font-bold text-[#fb7124]">colour-a-car · {template.id}</span>
      </div>
    </section>
  );
}

function CornerGuides() {
  return (
    <div aria-hidden className="pointer-events-none">
      <span className="absolute top-2 left-2 w-5 h-5 border-t-[3px] border-l-[3px] border-[#00a8e8] rounded-tl" />
      <span className="absolute top-2 right-2 w-5 h-5 border-t-[3px] border-r-[3px] border-[#00a8e8] rounded-tr" />
      <span className="absolute bottom-2 left-2 w-5 h-5 border-b-[3px] border-l-[3px] border-[#00a8e8] rounded-bl" />
      <span className="absolute bottom-2 right-2 w-5 h-5 border-b-[3px] border-r-[3px] border-[#00a8e8] rounded-br" />
    </div>
  );
}

export function PrintSheet({
  selectedId: controlledId,
  onSelectTemplate,
  onNextStep,
  onTryDemoCar,
}: {
  selectedId?: VehicleTemplateId;
  onSelectTemplate?: (id: VehicleTemplateId) => void;
  onNextStep?: () => void;
  onTryDemoCar?: (id: VehicleTemplateId) => void;
} = {}) {
  const [internalId, setInternalId] = useState<VehicleTemplateId>("beetle");
  const selectedId = controlledId ?? internalId;
  const setSelectedId = (id: VehicleTemplateId) => {
    setInternalId(id);
    onSelectTemplate?.(id);
  };

  const [layout, setLayout] = useState<LayoutMode>("single");

  const activeTemplate =
    VEHICLE_TEMPLATES.find((v) => v.id === selectedId) ?? VEHICLE_TEMPLATES[0];

  const sheetsToRender =
    layout === "pack" ? VEHICLE_TEMPLATES : [activeTemplate];

  const handleDownloadSvg = () => {
    const svg = carOutlineSvg({
      template: activeTemplate.id,
      strokeOnly: true,
      strokeWidth: 9,
      strokeColor: "#271b4a",
      withWhitePaperBg: true,
    });
    const blob = new Blob([svg], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `colour-a-car-${activeTemplate.id}.svg`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Step-by-Step Instructions Card (hidden when printing) */}
      <div className="no-print studio-card rounded-3xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="inline-block rounded-full bg-[#fb7124] text-[#fffdf5] text-xs font-extrabold uppercase tracking-wider px-3 py-1 mb-1.5">
              Step 1 · Pick &amp; Print
            </span>
            <h2 className="text-xl sm:text-2xl font-bold text-[#271b4a]">
              Choose Your Vehicle &amp; Print an A4 Colouring Sheet
            </h2>
          </div>
          {onTryDemoCar && (
            <button
              id="skip-print-demo-btn"
              type="button"
              onClick={() => onTryDemoCar(selectedId)}
              className="rounded-2xl bg-[#ff4d73] hover:bg-[#e63962] text-[#fffdf5] font-extrabold text-sm px-5 py-2.5 shadow-[0_3px_0_#b81d46] active:translate-y-0.5 transition cursor-pointer"
            >
              No Printer? Paint a Demo Car →
            </button>
          )}
        </div>

        {/* 3 Mini-Steps */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {[
            {
              step: "1A",
              title: "Pick a Vehicle Shape",
              desc: "Tap any of the 6 cheerful vehicles below.",
              bg: "bg-[#fff4cc] border-[#ffd166]",
              pill: "bg-[#ffb703] text-[#271b4a]",
            },
            {
              step: "1B",
              title: "Choose Sheet Layout",
              desc: "Print 1 big car, 2 cars per page, or all 6 for a class.",
              bg: "bg-[#ffedf2] border-[#ffb8ca]",
              pill: "bg-[#ff4d73] text-[#fffdf5]",
            },
            {
              step: "1C",
              title: "Print on Plain A4 Paper",
              desc: "Hit Print below, then move to Step 2 to colour it!",
              bg: "bg-[#e7f8ff] border-[#96ddff]",
              pill: "bg-[#00a8e8] text-[#fffdf5]",
            },
          ].map((s) => (
            <div key={s.step} className={`rounded-2xl border-2 p-3.5 ${s.bg}`}>
              <span
                className={`inline-block rounded-lg px-2 py-0.5 text-[11px] font-extrabold mb-1.5 ${s.pill}`}
              >
                Step {s.step}
              </span>
              <h3 className="text-sm font-extrabold text-[#271b4a]">{s.title}</h3>
              <p className="text-xs text-[#5a4b82] mt-0.5">{s.desc}</p>
            </div>
          ))}
        </div>

        {/* 1A: Choose vehicle */}
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#9a4604]">
              1A. Pick a vehicle template
            </h3>
            <span className="text-xs font-bold text-[#6c5b96]">
              {layout === "pack"
                ? "All 6 templates queued for printing"
                : activeTemplate.tagline}
            </span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
            {VEHICLE_TEMPLATES.map((tpl) => {
              const isSelected = layout !== "pack" && tpl.id === selectedId;
              const thumb = carOutlineSvg({
                template: tpl.id,
                strokeOnly: false,
                strokeWidth: 9,
              });
              return (
                <button
                  key={tpl.id}
                  id={`template-btn-${tpl.id}`}
                  type="button"
                  onClick={() => {
                    setSelectedId(tpl.id);
                    if (layout === "pack") setLayout("single");
                  }}
                  className={`group rounded-2xl p-2.5 text-center transition border-2 cursor-pointer ${
                    isSelected
                      ? "bg-[#ffe8b3] border-[#fb7124] shadow-md -translate-y-0.5"
                      : "bg-[#fffdf6] border-[#ffdca8] hover:border-[#ff4d73] hover:bg-[#fff0f4]"
                  }`}
                >
                  <div
                    className="w-full aspect-[460/260] flex items-center justify-center [&>svg]:w-full [&>svg]:h-full"
                    dangerouslySetInnerHTML={{ __html: thumb }}
                  />
                  <span className="mt-1.5 block text-xs font-extrabold text-[#271b4a] truncate">
                    {tpl.name}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* 1B & 1C: Sheet layout + Print action */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 pt-4 border-t-2 border-[#ffe2b3]">
          <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Sheet layout">
            <span className="text-xs font-extrabold uppercase tracking-wider text-[#9a4604] mr-1">
              1B. Layout:
            </span>
            {(
              [
                { id: "single", label: "1 Big Car (A4)" },
                { id: "double", label: "2 Cars / Sheet" },
                { id: "pack", label: "All 6 Class Pack" },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                id={`layout-btn-${opt.id}`}
                type="button"
                onClick={() => setLayout(opt.id)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-extrabold transition cursor-pointer ${
                  layout === opt.id
                    ? "bg-[#fb7124] text-[#fffdf5] shadow-sm"
                    : "bg-[#fff3d6] text-[#8c4308] hover:bg-[#ffe5a8]"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {layout !== "pack" && (
              <button
                id="download-svg-btn"
                type="button"
                onClick={handleDownloadSvg}
                className="rounded-2xl bg-[#e7f8ff] hover:bg-[#cef0ff] text-[#056092] border-2 border-[#96ddff] font-extrabold text-sm px-4 py-3 transition cursor-pointer"
              >
                Download SVG
              </button>
            )}
            <button
              id="print-sheet-btn"
              type="button"
              onClick={() => window.print()}
              className="rounded-2xl bg-[#fb7124] hover:bg-[#ea580c] text-[#fffdf5] font-extrabold text-sm px-6 py-3 shadow-[0_4px_0_#b53d06] active:translate-y-0.5 transition cursor-pointer"
            >
              Print {layout === "pack" ? "All 6 Sheets" : "Colouring Sheet"}
            </button>
            {onNextStep && (
              <button
                id="print-next-step-btn"
                type="button"
                onClick={onNextStep}
                className="rounded-2xl bg-[#10b981] hover:bg-[#059669] text-[#fffdf5] font-extrabold text-sm px-5 py-3 shadow-[0_4px_0_#047857] active:translate-y-0.5 transition cursor-pointer"
              >
                Next: Step 2 Colour →
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Printable A4 Sheet Preview(s) */}
      <div>
        {sheetsToRender.map((tpl) => (
          <PrintablePage
            key={tpl.id}
            template={tpl}
            doubleMode={layout === "double"}
          />
        ))}
      </div>
    </div>
  );
}
