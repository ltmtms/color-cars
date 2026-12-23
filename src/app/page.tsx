import Link from "next/link";
import { VEHICLE_TEMPLATES, carOutlineSvg } from "@/lib/car-svg";

export default function HomePage() {
  const previewCars = VEHICLE_TEMPLATES.slice(0, 4);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10 sm:py-14">
      {/* Hero */}
      <section className="text-center max-w-3xl mx-auto">
        <h1 className="text-4xl sm:text-5xl md:text-6xl font-bold text-slate-900 leading-[1.08] tracking-tight mb-4">
          Colour a car on paper, then watch it drive!
        </h1>
        <p className="text-base sm:text-lg text-slate-600 mb-8 max-w-2xl mx-auto leading-relaxed">
          Print a friendly car template, let kids decorate it with real crayons
          and markers, snap a photo with your camera, and send their handmade
          car cruising onto the animated cartoon road showcase.
        </p>

        {/* Primary 3-step actions */}
        <div className="flex flex-col sm:flex-row gap-3.5 justify-center">
          <Link
            id="home-print-link"
            href="/print"
            className="rounded-2xl bg-white hover:bg-amber-50 px-7 py-4 font-extrabold text-slate-900 shadow-[0_4px_0_#cbd5e1] ring-2 ring-slate-200 active:translate-y-0.5 transition"
          >
            1. Print Colouring Sheets
          </Link>
          <Link
            id="home-scan-link"
            href="/scan"
            className="rounded-2xl bg-rose-500 hover:bg-rose-600 px-7 py-4 font-extrabold text-white shadow-[0_4px_0_#be123c] active:translate-y-0.5 transition"
          >
            2. Scan Your Paper Car
          </Link>
          <Link
            id="home-showcase-link"
            href="/showcase"
            className="rounded-2xl bg-amber-400 hover:bg-amber-300 px-7 py-4 font-extrabold text-amber-950 shadow-[0_4px_0_#d97706] active:translate-y-0.5 transition"
          >
            3. Open Road Showcase
          </Link>
        </div>
      </section>

      {/* Live Illustrated Mini Parade Preview */}
      <section
        aria-label="Live preview of vehicles on the road"
        className="mt-12 relative rounded-3xl overflow-hidden shadow-2xl border-4 border-white bg-gradient-to-b from-sky-300 via-sky-100 to-emerald-400 h-56 sm:h-64"
      >
        {/* Distant hills */}
        <svg
          viewBox="0 0 1200 260"
          className="absolute inset-0 w-full h-full pointer-events-none"
          preserveAspectRatio="none"
          aria-hidden
        >
          <circle cx="1070" cy="54" r="28" fill="#fde047" />
          <path
            d="M 0 175 Q 240 85 520 148 T 1020 120 T 1200 150 L 1200 260 L 0 260 Z"
            fill="#62c37a"
          />
          <rect x="0" y="172" width="1200" height="62" fill="#525b6b" />
          <line
            x1="0"
            y1="203"
            x2="1200"
            y2="203"
            stroke="#fde047"
            strokeWidth="5"
            strokeDasharray="28 24"
          />
          <rect x="0" y="234" width="1200" height="28" fill="#3ca056" />
        </svg>

        {/* Animated preview fleet */}
        <div className="absolute inset-x-0 bottom-7 h-28 pointer-events-none">
          {previewCars.map((tpl, i) => {
            const svg = carOutlineSvg({
              template: tpl.id,
              strokeOnly: false,
              strokeWidth: 8,
            });
            return (
              <div
                key={tpl.id}
                className="absolute bottom-0 w-32 sm:w-40"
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

        <Link
          href="/showcase"
          className="absolute bottom-3 right-3 rounded-full bg-slate-900/75 hover:bg-slate-900 text-white text-xs font-extrabold px-4 py-1.5 backdrop-blur-sm transition"
        >
          Watch full 3-lane showcase →
        </Link>
      </section>

      {/* How It Works */}
      <section className="mt-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          {
            step: "01",
            title: "Print a Template",
            body: "Pick from 6 kid-friendly vehicles — Beetle, Turbo Racer, School Bus, Monster Truck, Fire Rescue, or Camper Van.",
            accent: "bg-amber-100 text-amber-900",
          },
          {
            step: "02",
            title: "Colour on Paper",
            body: "Use crayons, markers, or coloured pencils right at the desk. Thick black lines make staying inside fun and easy.",
            accent: "bg-rose-100 text-rose-900",
          },
          {
            step: "03",
            title: "Camera Scan",
            body: "Snap a photo in the browser — adaptive paper removal cuts out the car cleanly while keeping white windows intact.",
            accent: "bg-sky-100 text-sky-900",
          },
          {
            step: "04",
            title: "Road Parade",
            body: "Your car rolls onto the scenic 3-lane cartoon highway! Tap cars to honk, switch to Starry Night, or open Projector Mode.",
            accent: "bg-emerald-100 text-emerald-900",
          },
        ].map((item) => (
          <div
            key={item.step}
            className="rounded-2xl bg-white/85 backdrop-blur-sm p-5 shadow-sm ring-1 ring-slate-200/80"
          >
            <span
              className={`inline-block rounded-lg px-2.5 py-0.5 text-xs font-extrabold ${item.accent} mb-2.5`}
            >
              Step {item.step}
            </span>
            <h2 className="text-lg font-bold text-slate-900 mb-1.5">
              {item.title}
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              {item.body}
            </p>
          </div>
        ))}
      </section>
    </div>
  );
}
