"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { assetUrl } from "@/lib/gallery-client";

export function ScanQr({ size = 104 }: { size?: number }) {
  const [src, setSrc] = useState<string | null>(null);

  useEffect(() => {
    const baseScan = assetUrl("/scan/");
    const url =
      typeof window !== "undefined"
        ? `${window.location.origin}${baseScan}`
        : baseScan;
    QRCode.toDataURL(url, {
      margin: 1,
      width: size * 2,
      color: { dark: "#0f172a", light: "#ffffff" },
    }).then(setSrc);
  }, [size]);

  if (!src) {
    return (
      <div
        style={{ width: size, height: size }}
        className="bg-slate-100 rounded-lg border border-slate-200"
      />
    );
  }
  return (
    <img
      src={src}
      alt="QR code to open the Colour-a-Car scanner"
      width={size}
      height={size}
      className="rounded-lg border border-slate-200 bg-white p-1"
    />
  );
}
