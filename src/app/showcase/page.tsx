import type { Metadata } from "next";
import Link from "next/link";
import { ShowcaseScene } from "@/components/ShowcaseScene";

export const metadata: Metadata = {
  title: "Road Parade Showcase — Colour-a-Car",
  description:
    "Watch kids' scanned paper cars cruise along a lively 3-lane cartoon road with day, sunset, and starry night modes.",
};

export default function ShowcasePage() {
  return (
    <div className="max-w-6xl mx-auto px-4 py-6 sm:py-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-5">
        <div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
            Car Parade Showcase
          </h1>
          <p className="text-slate-600 text-sm sm:text-base mt-1">
            Scanned paper cars appear live on the rolling cartoon highway. Open
            Projector Mode for the big classroom screen!
          </p>
        </div>
        <div className="flex gap-2 shrink-0">
          <Link
            href="/print"
            className="rounded-xl bg-white hover:bg-slate-50 text-slate-800 font-bold text-sm px-4 py-2.5 shadow-sm ring-1 ring-slate-200 transition"
          >
            Print Sheets
          </Link>
          <Link
            href="/scan"
            className="rounded-xl bg-rose-500 hover:bg-rose-600 text-white font-extrabold text-sm px-5 py-2.5 shadow-[0_3px_0_#be123c] active:translate-y-0.5 transition"
          >
            + Scan a Car
          </Link>
        </div>
      </div>
      <ShowcaseScene />
    </div>
  );
}
