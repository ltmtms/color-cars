import type { Metadata } from "next";
import { ScanClient } from "@/components/ScanClient";

export const metadata: Metadata = {
  title: "Step 3: Scan Your Car — Colour-a-Car",
  description:
    "Use your camera, upload a photo, or try a Demo Car to cut it out in-browser and launch it onto the animated road showcase.",
};

export default function ScanPage() {
  return (
    <div className="max-w-5xl mx-auto px-4 py-8">
      <h1 className="sr-only">Scan Your Coloured Car</h1>
      <ScanClient />
    </div>
  );
}
