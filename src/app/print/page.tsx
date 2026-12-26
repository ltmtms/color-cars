import type { Metadata } from "next";
import Link from "next/link";
import { PrintSheet } from "@/components/PrintSheet";

export const metadata: Metadata = {
  title: "Step 1: Print Car Templates — Colour-a-Car",
  description:
    "Print A4 colouring sheets with 6 kid-friendly vehicles, thick outlines, and a QR code to scan straight onto the animated road showcase.",
};

export default function PrintPage() {
  return (
    <div className="max-w-5xl mx-auto px-4 py-8 print:max-w-none print:p-0">
      <div className="no-print mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-[#271b4a] tracking-tight">
            Printable Car Colouring Sheets
          </h1>
          <p className="text-[#5a4b82] text-sm sm:text-base mt-1">
            Print on plain A4 paper, colour with crayons, then scan onto the highway.
          </p>
        </div>
        <Link
          href="/"
          className="rounded-2xl bg-[#ff4d73] hover:bg-[#e63962] text-[#fffdf5] font-extrabold text-sm px-5 py-2.5 shadow-[0_3px_0_#b81d46] transition"
        >
          Open Full 4-Step Studio →
        </Link>
      </div>
      <PrintSheet />
    </div>
  );
}
