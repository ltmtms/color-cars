import type { Metadata } from "next";
import { PrintSheet } from "@/components/PrintSheet";

export const metadata: Metadata = {
  title: "Print Car Templates — Colour-a-Car",
  description:
    "Print A4 colouring sheets with 6 kid-friendly vehicles, thick outlines, and a QR code to scan straight onto the animated road showcase.",
};

export default function PrintPage() {
  return (
    <div className="max-w-5xl mx-auto px-4 py-8 print:max-w-none print:p-0">
      <div className="no-print mb-7 text-center">
        <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight mb-2">
          Printable Car Colouring Sheets
        </h1>
        <p className="text-slate-600 max-w-xl mx-auto text-sm sm:text-base">
          Choose a vehicle, print on plain white A4 paper, and let kids colour
          boldly with crayons or markers. Each sheet includes a scan QR code.
        </p>
      </div>
      <PrintSheet />
    </div>
  );
}
