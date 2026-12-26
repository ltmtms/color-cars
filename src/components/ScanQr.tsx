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
      color: { dark: "#271b4a", light: "#fffdf5" },
    }).then(setSrc);
  }, [size]);

  if (!src) {
    return (
      <div
        style={{ width: size, height: size }}
        className="bg-[#fff3d6] rounded-xl border-2 border-[#ffd166]"
      />
    );
  }
  return (
    <img
      src={src}
      alt="QR code to open the Colour-a-Car scanner"
      width={size}
      height={size}
      className="rounded-xl border-2 border-[#ffd166] bg-[#fffdf5] p-1"
    />
  );
}
