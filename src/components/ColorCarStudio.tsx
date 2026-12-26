"use client";

import { useMemo, useRef, useState } from "react";
import {
  VEHICLE_TEMPLATES,
  carOutlineSvg,
  type VehicleTemplateId,
} from "@/lib/car-svg";
import { PrintSheet } from "@/components/PrintSheet";
import {
  DemoCarWorkshop,
  type DemoCarConfig,
} from "@/components/DemoCarWorkshop";
import { ScanClient } from "@/components/ScanClient";
import { ShowcaseScene } from "@/components/ShowcaseScene";

type StudioStep = 1 | 2 | 3 | 4;

const STEPS: {
  id: StudioStep;
  shortLabel: string;
  title: string;
  subtitle: string;
  activeBg: string;
  idleBg: string;
  badgeBg: string;
}[] = [
  {
    id: 1,
    shortLabel: "Step 1",
    title: "Pick & Print",
    subtitle: "Choose a car & print A4",
    activeBg:
      "bg-[#fb7124] text-[#fffdf5] border-[#c2410c] shadow-[0_4px_0_#b53d06]",
    idleBg:
      "bg-[#fff6de] text-[#8c4308] border-[#ffd685] hover:bg-[#ffebc0]",
    badgeBg: "bg-[#ffb703] text-[#271b4a]",
  },
  {
    id: 2,
    shortLabel: "Step 2",
    title: "Colour & Demo Car",
    subtitle: "Crayons or paint a Demo Car",
    activeBg:
      "bg-[#ff4d73] text-[#fffdf5] border-[#b81d46] shadow-[0_4px_0_#b81d46]",
    idleBg:
      "bg-[#fff0f4] text-[#b4234a] border-[#ffc2d4] hover:bg-[#ffe1e9]",
    badgeBg: "bg-[#ffd166] text-[#271b4a]",
  },
  {
    id: 3,
    shortLabel: "Step 3",
    title: "Scan Your Car",
    subtitle: "Camera, upload, or Demo Car",
    activeBg:
      "bg-[#00a8e8] text-[#fffdf5] border-[#0369a1] shadow-[0_4px_0_#0369a1]",
    idleBg:
      "bg-[#e7f8ff] text-[#056092] border-[#96ddff] hover:bg-[#d1f2ff]",
    badgeBg: "bg-[#ffd166] text-[#271b4a]",
  },
  {
    id: 4,
    shortLabel: "Step 4",
    title: "Road Parade",
    subtitle: "Honk, drive & projector mode",
    activeBg:
      "bg-[#10b981] text-[#fffdf5] border-[#047857] shadow-[0_4px_0_#047857]",
    idleBg:
      "bg-[#e7fcf2] text-[#066e4c] border-[#8ce9c3] hover:bg-[#d1f8e6]",
    badgeBg: "bg-[#ffd166] text-[#271b4a]",
  },
];

export function ColorCarStudio() {
  const workspaceRef = useRef<HTMLDivElement>(null);
  const [activeStep, setActiveStep] = useState<StudioStep>(1);
  const [selectedTemplate, setSelectedTemplate] =
    useState<VehicleTemplateId>("beetle");
  const [pendingDemoCar, setPendingDemoCar] = useState<DemoCarConfig | null>(
    null
  );

  const previewCars = useMemo(() => VEHICLE_TEMPLATES.slice(0, 4), []);

  const goToStep = (step: StudioStep, scroll = true) => {
    setActiveStep(step);
    if (scroll) {
      setTimeout(() => {
        workspaceRef.current?.scrollIntoView({
          behavior: "smooth",
          block: "start",
        });
      }, 40);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-8 print:max-w-none print:p-0">
      {/* Sunlit Hero + Mini Parade Banner (hidden when printing) */}
      <section className="no-print studio-card rounded-3xl overflow-hidden">
        <div className="p-6 sm:p-8 text-center">
          <h1 className="text-3xl sm:text-5xl font-bold text-[#271b4a] leading-[1.08] tracking-tight mb-3">
            Colour a Car, Scan It, and Watch It Roll!
          </h1>
          <p className="text-sm sm:text-base text-[#5a4b82] max-w-2xl mx-auto leading-relaxed mb-6">
            Follow the 4 easy steps below: print a sheet, colour with real
            crayons (or paint an interactive{" "}
            <strong className="text-[#ff4d73]">Demo Car</strong> right here!),
            scan it in your browser, and cruise onto the cartoon highway.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              id="hero-start-step1-btn"
              type="button"
              onClick={() => goToStep(1)}
              className="rounded-2xl bg-[#fb7124] hover:bg-[#ea580c] text-[#fffdf5] font-extrabold text-sm sm:text-base px-6 py-3.5 shadow-[0_4px_0_#b53d06] active:translate-y-0.5 transition cursor-pointer"
            >
              Start Step 1: Pick &amp; Print
            </button>
            <button
              id="hero-demo-car-btn"
              type="button"
              onClick={() => goToStep(2)}
              className="rounded-2xl bg-[#ff4d73] hover:bg-[#e63962] text-[#fffdf5] font-extrabold text-sm sm:text-base px-6 py-3.5 shadow-[0_4px_0_#b81d46] active:translate-y-0.5 transition cursor-pointer"
            >
              Try Interactive Demo Car
            </button>
            <button
              id="hero-parade-btn"
              type="button"
              onClick={() => goToStep(4)}
              className="rounded-2xl bg-[#10b981] hover:bg-[#059669] text-[#fffdf5] font-extrabold text-sm sm:text-base px-6 py-3.5 shadow-[0_4px_0_#047857] active:translate-y-0.5 transition cursor-pointer"
            >
              Jump to Road Parade
            </button>
          </div>
        </div>

        {/* Animated Mini Parade Strip */}
        <div
          aria-label="Live preview of colourful demo cars driving"
          className="relative h-36 sm:h-44 overflow-hidden bg-gradient-to-b from-[#6ec6ff] via-[#b8e8ff] to-[#62c37a] border-t-4 border-[#ffd166]"
        >
          <svg
            viewBox="0 0 1200 200"
            className="absolute inset-0 w-full h-full pointer-events-none"
            preserveAspectRatio="none"
            aria-hidden
          >
            <circle cx="1090" cy="40" r="24" fill="#fde047" />
            <path
              d="M 0 128 Q 220 55 500 112 T 1010 86 T 1200 118 L 1200 200 L 0 200 Z"
              fill="#62c37a"
            />
            <rect x="0" y="130" width="1200" height="48" fill="#495075" />
            <line
              x1="0"
              y1="154"
              x2="1200"
              y2="154"
              stroke="#fde047"
              strokeWidth="4.5"
              strokeDasharray="28 22"
            />
            <rect x="0" y="178" width="1200" height="24" fill="#3ca056" />
          </svg>

          <div className="absolute inset-x-0 bottom-5 h-24 pointer-events-none">
            {previewCars.map((tpl, i) => {
              const svg = carOutlineSvg({
                template: tpl.id,
                strokeOnly: false,
                strokeWidth: 8,
              });
              return (
                <div
                  key={tpl.id}
                  className="absolute bottom-0 w-28 sm:w-36"
                  style={{
                    left: 0,
                    animation: `hero-cruise ${13 + i * 2}s linear ${-i * 3.5}s infinite`,
                  }}
                >
                  <div
                    className="[&>svg]:w-full [&>svg]:h-auto drop-shadow-md animate-[bounce-gentle_1.4s_ease-in-out_infinite]"
                    dangerouslySetInnerHTML={{ __html: svg }}
                  />
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Interactive 4-Step Process Stepper (hidden when printing) */}
      <div
        ref={workspaceRef}
        className="no-print scroll-mt-20 grid grid-cols-2 lg:grid-cols-4 gap-3"
        role="tablist"
        aria-label="Colour-a-Car 4-step process"
      >
        {STEPS.map((s) => {
          const isActive = activeStep === s.id;
          const isCompleted = activeStep > s.id;
          return (
            <button
              key={s.id}
              id={`studio-step-tab-${s.id}`}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => goToStep(s.id, false)}
              className={`rounded-2xl border-2 p-3.5 sm:p-4 text-left transition cursor-pointer ${
                isActive ? `${s.activeBg} -translate-y-0.5` : s.idleBg
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-1">
                <span
                  className={`inline-block rounded-lg px-2 py-0.5 text-[11px] font-extrabold ${
                    isActive
                      ? "bg-[#fffdf5]/25 text-[#fffdf5]"
                      : s.badgeBg
                  }`}
                >
                  {isCompleted ? `✓ ${s.shortLabel}` : s.shortLabel}
                </span>
              </div>
              <p className="font-display text-base sm:text-lg font-bold leading-tight">
                {s.title}
              </p>
              <p
                className={`text-xs mt-0.5 font-semibold ${
                  isActive ? "text-[#fffdf5]/90" : "opacity-80"
                }`}
              >
                {s.subtitle}
              </p>
            </button>
          );
        })}
      </div>

      {/* Active Step Workspace */}
      <div>
        {activeStep === 1 && (
          <PrintSheet
            selectedId={selectedTemplate}
            onSelectTemplate={setSelectedTemplate}
            onNextStep={() => goToStep(2)}
            onTryDemoCar={(tplId) => {
              setSelectedTemplate(tplId);
              goToStep(2);
            }}
          />
        )}

        {activeStep === 2 && (
          <DemoCarWorkshop
            initialTemplateId={selectedTemplate}
            onSkipToRealScan={() => goToStep(3)}
            onSendToScanner={(config) => {
              setPendingDemoCar(config);
              goToStep(3);
            }}
            onLaunchedToRoad={() => goToStep(4)}
          />
        )}

        {activeStep === 3 && (
          <ScanClient
            pendingDemoCar={pendingDemoCar}
            onClearPendingDemoCar={() => setPendingDemoCar(null)}
            onOpenShowcase={() => goToStep(4)}
            onGoToPrint={() => goToStep(1)}
          />
        )}

        {activeStep === 4 && (
          <ShowcaseScene
            onGoToScan={() => goToStep(3)}
            onGoToDemoBuilder={() => goToStep(2)}
          />
        )}
      </div>

      {/* Bottom Step-by-Step Navigation Bar (hidden when printing) */}
      <div className="no-print flex items-center justify-between gap-3 pt-2">
        <button
          id="prev-step-btn"
          type="button"
          disabled={activeStep === 1}
          onClick={() => goToStep((activeStep - 1) as StudioStep)}
          className="rounded-2xl bg-[#fff3d6] hover:bg-[#ffe5a8] text-[#8c4308] border-2 border-[#ffd685] font-extrabold text-sm px-5 py-3 disabled:opacity-40 transition cursor-pointer"
        >
          ← Previous Step
        </button>

        <span className="text-xs sm:text-sm font-extrabold text-[#6c5b96]">
          Step {activeStep} of 4 · {STEPS[activeStep - 1].title}
        </span>

        <button
          id="next-step-btn"
          type="button"
          disabled={activeStep === 4}
          onClick={() => goToStep((activeStep + 1) as StudioStep)}
          className="rounded-2xl bg-[#ff4d73] hover:bg-[#e63962] text-[#fffdf5] font-extrabold text-sm px-5 py-3 shadow-[0_3px_0_#b81d46] active:translate-y-0.5 disabled:opacity-40 disabled:shadow-none transition cursor-pointer"
        >
          Next Step →
        </button>
      </div>
    </div>
  );
}
