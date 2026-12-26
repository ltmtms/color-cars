import type { Metadata } from "next";
import Link from "next/link";
import { ShowcaseScene } from "@/components/ShowcaseScene";

export const metadata: Metadata = {
  title: "Step 4: Road Parade Showcase — Colour-a-Car",
  description:
    "Watch kids' scanned paper cars and Demo Cars cruise along a lively 3-lane cartoon road with day, sunset, and starry night modes.",
};

export default function ShowcasePage() {
  return (
    <div className="max-w-6xl mx-auto px-4 py-6 sm:py-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-5">
        <div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-[#271b4a] tracking-tight">
            Car Parade Showcase
          </h1>
          <p className="text-[#5a4b82] text-sm sm:text-base mt-1">
            Scanned paper cars and Demo Cars cruise live on the rolling cartoon
            highway. Open Projector Mode for the big classroom screen!
          </p>
        </div>
        <div className="flex gap-2 shrink-0">
          <Link
            href="/"
            className="rounded-xl bg-[#fff3d6] hover:bg-[#ffe5a8] text-[#8c4308] border-2 border-[#ffd685] font-extrabold text-sm px-4 py-2.5 transition"
          >
            4-Step Studio
          </Link>
          <Link
            href="/scan"
            className="rounded-xl bg-[#ff4d73] hover:bg-[#e63962] text-[#fffdf5] font-extrabold text-sm px-5 py-2.5 shadow-[0_3px_0_#b81d46] active:translate-y-0.5 transition"
          >
            + Scan a Car
          </Link>
        </div>
      </div>
      <ShowcaseScene />
    </div>
  );
}
