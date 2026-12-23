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
      }),
    [template.id]
  );

  return (
    <section
      className="print-page bg-white rounded-3xl shadow-xl ring-1 ring-slate-200/80 p-6 sm:p-10 mb-8 print:shadow-none print:ring-0 print:rounded-none print:p-4 print:mb-0 break-after-page"
      aria-label={`Printable ${template.name} colouring sheet`}
    >
      {/* Sheet header (outside scanning zone) */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b-2 border-dashed border-slate-200 pb-4 mb-6">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2">
            <span className="inline-block rounded-full border-2 border-slate-800 px-3 py-0.5 text-xs font-extrabold uppercase tracking-wider text-slate-800">
              Colour-a-Car
            </span>
            <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900">
              {template.name}
            </h2>
          </div>
          <p className="text-sm text-slate-600">
            Colour inside the thick lines with bright crayons or markers, then scan!
          </p>
          <p className="pt-1 text-sm font-bold text-slate-700">
            Driver&apos;s Name:{" "}
            <span className="inline-block w-48 border-b-2 border-slate-400 align-baseline" />
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <ScanQr size={88} />
          <div className="text-xs text-slate-500 max-w-[7.5rem] leading-snug">
            <p className="font-bold text-slate-700">Scan to drive!</p>
            <p>Point phone camera at QR to open scanner.</p>
          </div>
        </div>
      </div>

      {/* Clean white scanning zone with subtle corner guides */}
      {doubleMode ? (
        <div className="space-y-6">
          {[0, 1].map((idx) => (
            <div
              key={idx}
              className="relative rounded-2xl bg-white px-6 py-5 border border-dashed border-slate-200"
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
        <div className="relative rounded-2xl bg-white px-6 py-10 sm:px-12 sm:py-14 my-4">
          <CornerGuides />
          <div
            className="mx-auto max-w-2xl [&>svg]:w-full [&>svg]:h-auto"
            dangerouslySetInnerHTML={{ __html: svg }}
          />
        </div>
      )}

      <div className="mt-6 pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-400">
        <span>Tip: Keep the white border around your car clean for the best camera scan.</span>
        <span className="font-semibold text-slate-500">colour-a-car · {template.id}</span>
      </div>
    </section>
  );
}

function CornerGuides() {
  return (
    <div aria-hidden className="pointer-events-none">
      <span className="absolute top-2 left-2 w-5 h-5 border-t-2 border-l-2 border-slate-300 rounded-tl" />
      <span className="absolute top-2 right-2 w-5 h-5 border-t-2 border-r-2 border-slate-300 rounded-tr" />
      <span className="absolute bottom-2 left-2 w-5 h-5 border-b-2 border-l-2 border-slate-300 rounded-bl" />
      <span className="absolute bottom-2 right-2 w-5 h-5 border-b-2 border-r-2 border-slate-300 rounded-br" />
    </div>
  );
}

export function PrintSheet() {
  const [selectedId, setSelectedId] = useState<VehicleTemplateId>("beetle");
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
    <div>
      {/* Interactive Print Studio Controls (hidden when printing) */}
      <div className="no-print mb-8 rounded-3xl bg-white/90 backdrop-blur-sm p-5 sm:p-6 shadow-lg ring-1 ring-amber-200/80 space-y-5">
        {/* Step 1: Choose vehicle */}
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <h2 className="text-sm font-extrabold uppercase tracking-wider text-slate-600">
              1. Pick a vehicle template
            </h2>
            <span className="text-xs font-semibold text-slate-500">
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
                      ? "bg-amber-50 border-rose-500 shadow-md -translate-y-0.5"
                      : "bg-white border-slate-200 hover:border-rose-300 hover:bg-rose-50/40"
                  }`}
                >
                  <div
                    className="w-full aspect-[460/260] flex items-center justify-center [&>svg]:w-full [&>svg]:h-full"
                    dangerouslySetInnerHTML={{ __html: thumb }}
                  />
                  <span className="mt-1.5 block text-xs font-extrabold text-slate-800 truncate">
                    {tpl.name}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Step 2: Sheet layout + Print action */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 pt-4 border-t border-slate-100">
          <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Sheet layout">
            <span className="text-xs font-extrabold uppercase tracking-wider text-slate-500 mr-1">
              2. Layout:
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
                className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition cursor-pointer ${
                  layout === opt.id
                    ? "bg-slate-900 text-white shadow-sm"
                    : "bg-slate-100 text-slate-700 hover:bg-slate-200"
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
                className="rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-sm px-4 py-3 transition cursor-pointer"
              >
                Download SVG
              </button>
            )}
            <button
              id="print-sheet-btn"
              type="button"
              onClick={() => window.print()}
              className="rounded-2xl bg-rose-500 hover:bg-rose-600 text-white font-extrabold text-sm px-6 py-3 shadow-[0_4px_0_#be123c] active:translate-y-0.5 active:shadow-[0_2px_0_#be123c] transition cursor-pointer"
            >
              Print {layout === "pack" ? "All 6 Sheets" : "Colouring Sheet"}
            </button>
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
