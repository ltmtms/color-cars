import type { Metadata } from "next";
import { ScanClient } from "@/components/ScanClient";

export const metadata: Metadata = {
  title: "Scan Your Car — Colour-a-Car",
  description:
    "Use your camera or upload a photo of your coloured paper car to cut it out in-browser and launch it onto the animated road showcase.",
};

export default function ScanPage() {
  return <ScanClient />;
}
