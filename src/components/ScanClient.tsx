"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  canvasToPngBlob,
  extractCarFromCanvas,
  generateSamplePaperPhotoCanvas,
  renderDemoCarPaperPhotoCanvas,
} from "@/lib/canvas-extract";
import { addGalleryCar } from "@/lib/gallery-client";
import type { DemoCarConfig } from "@/components/DemoCarWorkshop";

type Step = "camera" | "preview" | "done";

const CAMERA_CROP_GUIDE = { x: 0.06, y: 0.1, w: 0.88, h: 0.8 };

export function ScanClient({
  pendingDemoCar,
  onClearPendingDemoCar,
  onOpenShowcase,
  onGoToPrint,
}: {
  pendingDemoCar?: DemoCarConfig | null;
  onClearPendingDemoCar?: () => void;
  onOpenShowcase?: () => void;
  onGoToPrint?: () => void;
} = {}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const captureRef = useRef<HTMLCanvasElement>(null);
  const previewRef = useRef<HTMLCanvasElement>(null);
  const extractedRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [step, setStep] = useState<Step>("camera");
  const [facingMode, setFacingMode] = useState<"environment" | "user">("environment");
  const [cameraReady, setCameraReady] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // Extraction tuning options (live-adjustable in preview!)
  const [sensitivity, setSensitivity] = useState(50);
  const [keepInteriorWhite, setKeepInteriorWhite] = useState(true);
  const [boostColors, setBoostColors] = useState(true);
  const [flipHorizontal, setFlipHorizontal] = useState(false);
  const [rotateTurns, setRotateTurns] = useState(0);
  const [useCropGuide, setUseCropGuide] = useState(false);
  const [extractVersion, setExtractVersion] = useState(0);

  // Magic eraser tool on preview canvas
  const [eraserMode, setEraserMode] = useState(false);
  const [eraserUsed, setEraserUsed] = useState(false);
  const erasingRef = useRef(false);

  // Driver name & done preview
  const [name, setName] = useState("");
  const [donePreviewUrl, setDonePreviewUrl] = useState<string | null>(null);
  const [submittedName, setSubmittedName] = useState<string | null>(null);

  const stopCamera = useCallback(() => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setCameraReady(false);
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function start() {
      setCameraError(null);
      setCameraReady(false);
      if (
        typeof navigator === "undefined" ||
        !navigator.mediaDevices?.getUserMedia
      ) {
        setCameraError(
          "Camera is not available in this browser — use Upload Paper Photo or Load a Demo Car below!"
        );
        return;
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: facingMode },
            width: { ideal: 1280 },
            height: { ideal: 960 },
          },
          audio: false,
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
          if (!cancelled) setCameraReady(true);
        }
      } catch {
        if (!cancelled) {
          setCameraError(
            "Camera access is unavailable or blocked — you can still Upload a photo or Load a Demo Car below!"
          );
        }
      }
    }
    if (step === "camera" && !pendingDemoCar) start();
    return () => {
      cancelled = true;
      stopCamera();
    };
  }, [step, facingMode, stopCamera, pendingDemoCar]);

  const drawCanvasToPreview = useCallback((out: HTMLCanvasElement) => {
    const prev = previewRef.current;
    if (!prev) return;
    prev.width = out.width;
    prev.height = out.height;
    const ctx = prev.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, prev.width, prev.height);
    ctx.drawImage(out, 0, 0);
  }, []);

  const computeExtraction = useCallback(
    (opts: {
      sensitivity: number;
      keepInteriorWhite: boolean;
      boostColors: boolean;
      flipHorizontal: boolean;
      rotateTurns: number;
      useCropGuide: boolean;
    }) => {
      const source = captureRef.current;
      if (!source || !source.width || !source.height) return false;
      try {
        const out = extractCarFromCanvas(source, {
          sensitivity: opts.sensitivity,
          keepInteriorWhite: opts.keepInteriorWhite,
          boostColors: opts.boostColors,
          flipHorizontal: opts.flipHorizontal,
          rotateQuarterTurns: opts.rotateTurns,
          cropRegion: opts.useCropGuide ? CAMERA_CROP_GUIDE : undefined,
        });
        extractedRef.current = out;
        drawCanvasToPreview(out);
        setEraserUsed(false);
        setError(null);
        setExtractVersion((v) => v + 1);
        return true;
      } catch (e) {
        setError(
          e instanceof Error
            ? e.message
            : "Extraction failed — try adjusting the Paper Cleanup slider."
        );
        return false;
      }
    },
    [drawCanvasToPreview]
  );

  useEffect(() => {
    if (step !== "preview") return;
    const out = extractedRef.current;
    if (out) drawCanvasToPreview(out);
  }, [step, extractVersion, drawCanvasToPreview]);

  const updateOptionAndExtract = useCallback(
    (
      patch: Partial<{
        sensitivity: number;
        keepInteriorWhite: boolean;
        boostColors: boolean;
        flipHorizontal: boolean;
        rotateTurns: number;
        useCropGuide: boolean;
      }>
    ) => {
      const next = {
        sensitivity: patch.sensitivity ?? sensitivity,
        keepInteriorWhite: patch.keepInteriorWhite ?? keepInteriorWhite,
        boostColors: patch.boostColors ?? boostColors,
        flipHorizontal: patch.flipHorizontal ?? flipHorizontal,
        rotateTurns: patch.rotateTurns ?? rotateTurns,
        useCropGuide: patch.useCropGuide ?? useCropGuide,
      };
      if (patch.sensitivity !== undefined) setSensitivity(patch.sensitivity);
      if (patch.keepInteriorWhite !== undefined)
        setKeepInteriorWhite(patch.keepInteriorWhite);
      if (patch.boostColors !== undefined) setBoostColors(patch.boostColors);
      if (patch.flipHorizontal !== undefined)
        setFlipHorizontal(patch.flipHorizontal);
      if (patch.rotateTurns !== undefined) setRotateTurns(patch.rotateTurns);
      if (patch.useCropGuide !== undefined) setUseCropGuide(patch.useCropGuide);
      computeExtraction(next);
    },
    [
      sensitivity,
      keepInteriorWhite,
      boostColors,
      flipHorizontal,
      rotateTurns,
      useCropGuide,
      computeExtraction,
    ]
  );

  const enterPreviewFromSource = useCallback(
    (fromCamera: boolean, suggestedName?: string) => {
      setLoading(true);
      setError(null);
      const initialOpts = {
        sensitivity: 50,
        keepInteriorWhite: true,
        boostColors: true,
        flipHorizontal: false,
        rotateTurns: 0,
        useCropGuide: fromCamera,
      };
      setSensitivity(initialOpts.sensitivity);
      setKeepInteriorWhite(initialOpts.keepInteriorWhite);
      setBoostColors(initialOpts.boostColors);
      setFlipHorizontal(initialOpts.flipHorizontal);
      setRotateTurns(initialOpts.rotateTurns);
      setUseCropGuide(initialOpts.useCropGuide);
      setEraserMode(false);
      if (suggestedName) {
        setName(suggestedName);
      }

      const ok = computeExtraction(initialOpts);
      setLoading(false);
      if (ok) {
        stopCamera();
        setStep("preview");
      }
    },
    [computeExtraction, stopCamera]
  );

  // Auto-load a custom Demo Car sent from Step 2!
  useEffect(() => {
    if (!pendingDemoCar) return;
    let alive = true;
    (async () => {
      setLoading(true);
      setError(null);
      try {
        const { canvas: sample, suggestedName } =
          await renderDemoCarPaperPhotoCanvas({
            templateId: pendingDemoCar.templateId,
            palette: pendingDemoCar.palette,
            driverName: pendingDemoCar.driverName,
          });
        if (!alive) return;
        const cap = captureRef.current;
        if (!cap) return;
        cap.width = sample.width;
        cap.height = sample.height;
        cap.getContext("2d")?.drawImage(sample, 0, 0);
        enterPreviewFromSource(false, suggestedName);
        onClearPendingDemoCar?.();
      } catch (e) {
        if (alive) {
          setError(
            e instanceof Error ? e.message : "Could not load your Demo Car."
          );
          setLoading(false);
        }
      }
    })();
    return () => {
      alive = false;
    };
  }, [pendingDemoCar, enterPreviewFromSource, onClearPendingDemoCar]);

  const onCapture = useCallback(() => {
    const video = videoRef.current;
    const canvas = captureRef.current;
    if (!video || !canvas) return;
    const w = video.videoWidth;
    const h = video.videoHeight;
    if (!w || !h) {
      setError("Camera is still warming up — wait a second and try again.");
      return;
    }
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.drawImage(video, 0, 0);
    enterPreviewFromSource(true);
  }, [enterPreviewFromSource]);

  const onFile = useCallback(
    (file: File) => {
      setError(null);
      setLoading(true);
      const img = new Image();
      const url = URL.createObjectURL(file);
      img.onload = () => {
        const canvas = captureRef.current;
        if (!canvas) {
          URL.revokeObjectURL(url);
          setLoading(false);
          return;
        }
        canvas.width = img.naturalWidth;
        canvas.height = img.naturalHeight;
        canvas.getContext("2d")?.drawImage(img, 0, 0);
        URL.revokeObjectURL(url);
        enterPreviewFromSource(false);
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        setLoading(false);
        setError("Could not read that image file.");
      };
      img.src = url;
    },
    [enterPreviewFromSource]
  );

  const onTrySample = useCallback(async () => {
    setError(null);
    setLoading(true);
    try {
      const { canvas: sample, suggestedName } =
        await generateSamplePaperPhotoCanvas();
      const cap = captureRef.current;
      if (!cap) return;
      cap.width = sample.width;
      cap.height = sample.height;
      cap.getContext("2d")?.drawImage(sample, 0, 0);
      enterPreviewFromSource(false, suggestedName);
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Could not create Demo Car sheet."
      );
      setLoading(false);
    }
  }, [enterPreviewFromSource]);

  // Magic eraser pointer handlers on preview canvas
  const eraseAtPointer = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!eraserMode) return;
    const canvas = previewRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * canvas.width;
    const y = ((e.clientY - rect.top) / rect.height) * canvas.height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.save();
    ctx.globalCompositeOperation = "destination-out";
    ctx.beginPath();
    ctx.arc(x, y, Math.max(12, canvas.width * 0.032), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    setEraserUsed(true);
  };

  const onSubmit = useCallback(async () => {
    const canvas = previewRef.current;
    if (!canvas || !canvas.width || !canvas.height) return;
    setLoading(true);
    setError(null);
    try {
      const blob = await canvasToPngBlob(canvas);
      const saved = await addGalleryCar(blob, name.trim() || undefined);
      setDonePreviewUrl(saved.imageUrl);
      setSubmittedName(saved.displayName ?? "Your Car");
      setStep("done");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save car.");
    } finally {
      setLoading(false);
    }
  }, [name]);

  return (
    <div className="space-y-6">
      {/* Step-by-Step Instructions Banner */}
      <div className="studio-card-sky rounded-3xl p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <span className="inline-block rounded-full bg-[#00a8e8] text-[#fffdf5] text-xs font-extrabold uppercase tracking-wider px-3 py-1 mb-1.5">
              Step 3 · Scan &amp; Cut Out
            </span>
            <h2 className="text-xl sm:text-2xl font-bold text-[#271b4a]">
              Snap Your Paper Car — or Test a Demo Car!
            </h2>
          </div>

          {/* Sub-step pill bar */}
          <div className="flex flex-wrap items-center gap-1.5 text-xs font-extrabold">
            {(
              [
                { id: "camera", label: "3A. Capture" },
                { id: "preview", label: "3B. Polish & Name" },
                { id: "done", label: "3C. Ready!" },
              ] as const
            ).map((s, idx) => {
              const active = step === s.id;
              const passed =
                (step === "preview" && idx === 0) || (step === "done" && idx < 2);
              return (
                <span
                  key={s.id}
                  className={`rounded-full px-3 py-1 transition ${
                    active
                      ? "bg-[#ff4d73] text-[#fffdf5] shadow-sm"
                      : passed
                        ? "bg-[#d1fae5] text-[#065f46]"
                        : "bg-[#dff4ff] text-[#0369a1]"
                  }`}
                >
                  {s.label}
                </span>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {[
            {
              step: "3A",
              title: "Hold Paper Flat in Bright Light",
              desc: "Snap a photo, upload an image, or click Try a Demo Car Sheet.",
              bg: "bg-[#fffdf6] border-[#96ddff]",
              pill: "bg-[#00a8e8] text-[#fffdf5]",
            },
            {
              step: "3B",
              title: "Fine-Tune & Wipe Stray Spots",
              desc: "Slide Paper Cleanup or drag the Magic Eraser — white windows stay intact!",
              bg: "bg-[#fff6e0] border-[#ffd670]",
              pill: "bg-[#ffb703] text-[#271b4a]",
            },
            {
              step: "3C",
              title: "Name Your Driver & Launch",
              desc: "Give your car a fun name and send it straight onto the 3-lane road!",
              bg: "bg-[#e7fcf2] border-[#8ce9c3]",
              pill: "bg-[#10b981] text-[#fffdf5]",
            },
          ].map((item) => (
            <div key={item.step} className={`rounded-2xl border-2 p-3.5 ${item.bg}`}>
              <span
                className={`inline-block rounded-lg px-2 py-0.5 text-[11px] font-extrabold mb-1.5 ${item.pill}`}
              >
                Step {item.step}
              </span>
              <h3 className="text-sm font-extrabold text-[#271b4a]">{item.title}</h3>
              <p className="text-xs text-[#5a4b82] mt-0.5">{item.desc}</p>
            </div>
          ))}
        </div>
      </div>

      {error && (
        <div
          className="rounded-2xl bg-[#ffe8ee] border-2 border-[#ff8fa3] text-[#a3163b] text-sm font-bold px-4 py-3"
          role="alert"
        >
          {error}
        </div>
      )}

      {/* STEP 3A: CAMERA / UPLOAD / DEMO CAR */}
      {step === "camera" && (
        <div className="max-w-2xl mx-auto studio-card rounded-3xl p-4 sm:p-6 space-y-4">
          <div className="relative rounded-2xl overflow-hidden bg-[#261e52] aspect-[4/3] ring-4 ring-[#ffd166]">
            <video
              ref={videoRef}
              playsInline
              muted
              className="w-full h-full object-cover"
            />

            {/* Framing guide overlay */}
            {cameraReady && (
              <div
                aria-hidden
                className="pointer-events-none absolute inset-0 flex items-center justify-center"
              >
                <div className="relative w-[88%] h-[80%] rounded-2xl border-2 border-dashed border-[#fff8e7]/85 shadow-[0_0_0_9999px_rgba(38,30,82,0.38)]">
                  <span className="absolute -top-0.5 -left-0.5 w-6 h-6 border-t-4 border-l-4 border-[#ffd166] rounded-tl-xl" />
                  <span className="absolute -top-0.5 -right-0.5 w-6 h-6 border-t-4 border-r-4 border-[#ffd166] rounded-tr-xl" />
                  <span className="absolute -bottom-0.5 -left-0.5 w-6 h-6 border-b-4 border-l-4 border-[#ffd166] rounded-bl-xl" />
                  <span className="absolute -bottom-0.5 -right-0.5 w-6 h-6 border-b-4 border-r-4 border-[#ffd166] rounded-br-xl" />
                  <span className="absolute bottom-2 left-1/2 -translate-x-1/2 rounded-full bg-[#261e52]/85 px-3 py-1 text-[11px] font-bold text-[#fff8e7] whitespace-nowrap">
                    Fit your coloured car inside · facing right →
                  </span>
                </div>
              </div>
            )}

            {/* Flip camera button */}
            {cameraReady && (
              <button
                id="flip-camera-btn"
                type="button"
                onClick={() =>
                  setFacingMode((m) => (m === "environment" ? "user" : "environment"))
                }
                className="absolute top-3 right-3 rounded-full bg-[#ff4d73] hover:bg-[#e63962] text-[#fffdf5] text-xs font-extrabold px-3.5 py-1.5 shadow cursor-pointer"
              >
                Switch Camera
              </button>
            )}

            {/* Fallback overlay when camera is unavailable */}
            {!cameraReady && (
              <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center bg-gradient-to-br from-[#2d2463] via-[#3a2a75] to-[#1e407a] text-[#fff8e7]">
                <span className="mb-3 inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[#ffb703] text-[#271b4a] font-display text-2xl font-bold shadow-md">
                  📷
                </span>
                <p className="text-base font-extrabold mb-1 text-[#ffe8a3]">
                  {cameraError ? "Ready for Photo or Demo Car!" : "Starting Camera…"}
                </p>
                <p className="text-xs text-[#d6e9ff] max-w-xs leading-relaxed">
                  {cameraError ??
                    "Allow camera access to scan a paper colouring sheet directly."}
                </p>
              </div>
            )}
          </div>

          <button
            id="snap-extract-btn"
            type="button"
            disabled={loading || !cameraReady}
            onClick={onCapture}
            className="w-full rounded-2xl bg-[#ff4d73] hover:bg-[#e63962] text-[#fffdf5] font-extrabold text-base py-4 shadow-[0_4px_0_#b81d46] active:translate-y-0.5 disabled:opacity-45 disabled:shadow-none transition cursor-pointer"
          >
            {loading ? "Cutting out car…" : "Snap & Cut Out Car"}
          </button>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <label
              htmlFor="upload-car-photo"
              className="flex items-center justify-center gap-2 rounded-2xl bg-[#ffd166] hover:bg-[#ffc233] text-[#271b4a] font-extrabold text-sm py-3.5 px-4 shadow-[0_3px_0_#d98a00] active:translate-y-0.5 cursor-pointer transition text-center"
            >
              <span>Upload Paper Photo</span>
              <input
                id="upload-car-photo"
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) onFile(f);
                  e.target.value = "";
                }}
              />
            </label>

            <button
              id="try-sample-scan-btn"
              type="button"
              disabled={loading}
              onClick={onTrySample}
              className="rounded-2xl bg-[#00a8e8] hover:bg-[#0091c9] text-[#fffdf5] font-extrabold text-sm py-3.5 px-4 shadow-[0_3px_0_#0369a1] active:translate-y-0.5 transition cursor-pointer disabled:opacity-50"
            >
              Try a Demo Car Sheet
            </button>
          </div>

          <p className="text-center text-xs font-bold text-[#6c5b96]">
            Need a colouring sheet first?{" "}
            {onGoToPrint ? (
              <button
                type="button"
                onClick={onGoToPrint}
                className="text-[#fb7124] font-extrabold underline cursor-pointer"
              >
                Go back to Step 1 (Print)
              </button>
            ) : (
              <Link href="/print" className="text-[#fb7124] font-extrabold underline">
                Print one here
              </Link>
            )}
            .
          </p>
        </div>
      )}

      {/* STEP 3B: LIVE CUTOUT PREVIEW & POLISH */}
      {step === "preview" && (
        <div className="max-w-2xl mx-auto studio-card rounded-3xl p-4 sm:p-6 space-y-5">
          {/* Soft pastel sky checkerboard preview */}
          <div className="relative">
            <div
              className={`cutout-checkerboard rounded-2xl p-4 min-h-[240px] sm:min-h-[280px] flex items-center justify-center ring-4 ${
                eraserMode ? "ring-[#ff4d73]" : "ring-[#ffd166]"
              }`}
            >
              <canvas
                ref={previewRef}
                onPointerDown={(e) => {
                  if (!eraserMode) return;
                  e.currentTarget.setPointerCapture(e.pointerId);
                  erasingRef.current = true;
                  eraseAtPointer(e);
                }}
                onPointerMove={(e) => {
                  if (erasingRef.current) eraseAtPointer(e);
                }}
                onPointerUp={() => {
                  erasingRef.current = false;
                }}
                onPointerCancel={() => {
                  erasingRef.current = false;
                }}
                className={`max-w-full max-h-64 object-contain drop-shadow-md ${
                  eraserMode ? "cursor-crosshair touch-none" : ""
                }`}
              />
            </div>

            {eraserMode && (
              <p className="mt-2 text-center text-xs font-extrabold text-[#d92652]">
                Magic Eraser active — drag over any stray paper spots to wipe them away!
              </p>
            )}
          </div>

          {/* Live tuning controls */}
          <div className="rounded-2xl bg-[#fff3df] border-2 border-[#ffd494] p-4 space-y-3.5">
            <div>
              <div className="flex items-center justify-between text-xs font-extrabold text-[#271b4a] mb-1.5">
                <label htmlFor="sensitivity-slider">Paper Cleanup Strength</label>
                <span className="text-[#ff4d73]">{sensitivity}%</span>
              </div>
              <input
                id="sensitivity-slider"
                type="range"
                min={10}
                max={90}
                value={sensitivity}
                onChange={(e) =>
                  updateOptionAndExtract({ sensitivity: Number(e.target.value) })
                }
                className="w-full accent-[#ff4d73] cursor-pointer"
              />
              <div className="flex justify-between text-[11px] text-[#6c5b96] font-bold">
                <span>Keep pale crayon</span>
                <span>Remove darker shadows</span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button
                id="toggle-interior-white-btn"
                type="button"
                onClick={() =>
                  updateOptionAndExtract({
                    keepInteriorWhite: !keepInteriorWhite,
                  })
                }
                className={`rounded-full px-3 py-1.5 text-xs font-extrabold transition cursor-pointer ${
                  keepInteriorWhite
                    ? "bg-[#00a8e8] text-[#fffdf5]"
                    : "bg-[#fffdf6] text-[#5a4b82] border border-[#ffd494]"
                }`}
              >
                {keepInteriorWhite ? "✓ Keep White Windows" : "Keep White Windows"}
              </button>

              <button
                id="toggle-boost-btn"
                type="button"
                onClick={() =>
                  updateOptionAndExtract({ boostColors: !boostColors })
                }
                className={`rounded-full px-3 py-1.5 text-xs font-extrabold transition cursor-pointer ${
                  boostColors
                    ? "bg-[#ffb703] text-[#271b4a]"
                    : "bg-[#fffdf6] text-[#5a4b82] border border-[#ffd494]"
                }`}
              >
                {boostColors ? "✓ Bright Crayon Boost" : "Bright Crayon Boost"}
              </button>

              <button
                id="flip-car-btn"
                type="button"
                onClick={() =>
                  updateOptionAndExtract({ flipHorizontal: !flipHorizontal })
                }
                className="rounded-full bg-[#fffdf6] hover:bg-[#ffe8c2] text-[#271b4a] border border-[#ffd494] px-3 py-1.5 text-xs font-extrabold transition cursor-pointer"
              >
                Flip Left ↔ Right
              </button>

              <button
                id="rotate-car-btn"
                type="button"
                onClick={() =>
                  updateOptionAndExtract({ rotateTurns: (rotateTurns + 1) % 4 })
                }
                className="rounded-full bg-[#fffdf6] hover:bg-[#ffe8c2] text-[#271b4a] border border-[#ffd494] px-3 py-1.5 text-xs font-extrabold transition cursor-pointer"
              >
                Rotate 90°
              </button>

              <button
                id="eraser-tool-btn"
                type="button"
                onClick={() => setEraserMode((v) => !v)}
                className={`rounded-full px-3 py-1.5 text-xs font-extrabold transition cursor-pointer ${
                  eraserMode
                    ? "bg-[#ff4d73] text-[#fffdf5]"
                    : "bg-[#fffdf6] hover:bg-[#ffe8ee] text-[#b4234a] border border-[#ffc2d4]"
                }`}
              >
                {eraserMode ? "Done Erasing" : "Magic Eraser"}
              </button>

              {eraserUsed && (
                <button
                  id="reset-eraser-btn"
                  type="button"
                  onClick={() => {
                    if (extractedRef.current) {
                      drawCanvasToPreview(extractedRef.current);
                    }
                    setEraserUsed(false);
                  }}
                  className="rounded-full bg-[#ffe5ec] text-[#b4234a] px-3 py-1.5 text-xs font-extrabold cursor-pointer"
                >
                  Undo Erase
                </button>
              )}
            </div>
          </div>

          {/* Driver Name */}
          <div>
            <label
              htmlFor="driver-name-input"
              className="block text-xs font-extrabold uppercase tracking-wider text-[#9a4604] mb-1.5"
            >
              Driver&apos;s Name (shown above your car)
            </label>
            <input
              id="driver-name-input"
              type="text"
              placeholder="e.g. Maya's Turbo Car"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-2xl border-2 border-[#ffc680] focus:border-[#ff4d73] focus:outline-none px-4 py-3 text-base font-extrabold text-[#271b4a] bg-[#fffdf7]"
              maxLength={32}
            />
          </div>

          {/* Submit actions */}
          <div className="flex gap-3">
            <button
              id="retake-btn"
              type="button"
              className="flex-1 rounded-2xl border-2 border-[#ffc680] bg-[#fff5e4] hover:bg-[#ffe8c2] py-3.5 font-extrabold text-[#8c4308] transition cursor-pointer"
              onClick={() => {
                setStep("camera");
                setError(null);
              }}
            >
              Retake
            </button>
            <button
              id="send-to-parade-btn"
              type="button"
              disabled={loading}
              onClick={onSubmit}
              className="flex-[1.6] rounded-2xl bg-[#10b981] hover:bg-[#059669] text-[#fffdf5] font-extrabold py-3.5 shadow-[0_4px_0_#047857] active:translate-y-0.5 disabled:opacity-50 transition cursor-pointer"
            >
              {loading ? "Launching…" : "Send to Step 4 Road Parade!"}
            </button>
          </div>
        </div>
      )}

      {/* STEP 3C: CELEBRATION */}
      {step === "done" && (
        <div className="max-w-2xl mx-auto studio-card-mint rounded-3xl p-6 sm:p-8 text-center space-y-5">
          <div className="inline-block rounded-full bg-[#10b981] text-[#fffdf5] text-xs font-extrabold uppercase tracking-wider px-4 py-1">
            Car Ready to Roll!
          </div>
          <h3 className="text-2xl sm:text-3xl font-extrabold text-[#271b4a]">
            {submittedName} is on the road!
          </h3>

          {donePreviewUrl && (
            <div className="relative mx-auto max-w-sm rounded-2xl bg-gradient-to-b from-[#9ce0ff] via-[#dff6ff] to-[#4a4e73] pt-6 pb-4 px-6 overflow-hidden border-4 border-[#ffd166]">
              <img
                src={donePreviewUrl}
                alt={submittedName ?? "Scanned car"}
                className="mx-auto max-h-36 w-auto drop-shadow-lg animate-[bounce-gentle_1.4s_ease-in-out_infinite]"
              />
              <div className="mt-2 h-1.5 w-full border-t-2 border-dashed border-[#fde047]" />
            </div>
          )}

          <div className="flex flex-col sm:flex-row gap-3 justify-center pt-2">
            {onOpenShowcase ? (
              <button
                id="open-showcase-link"
                type="button"
                onClick={onOpenShowcase}
                className="rounded-2xl bg-[#ff4d73] hover:bg-[#e63962] text-[#fffdf5] font-extrabold px-8 py-4 shadow-[0_4px_0_#b81d46] active:translate-y-0.5 transition cursor-pointer"
              >
                Watch on Step 4 Road Parade →
              </button>
            ) : (
              <Link
                id="open-showcase-link"
                href="/showcase"
                className="rounded-2xl bg-[#ff4d73] hover:bg-[#e63962] text-[#fffdf5] font-extrabold px-8 py-4 shadow-[0_4px_0_#b81d46] active:translate-y-0.5 transition"
              >
                Watch on Road Parade →
              </Link>
            )}
            <button
              id="scan-another-btn"
              type="button"
              className="rounded-2xl bg-[#ffd166] hover:bg-[#ffc233] text-[#271b4a] font-extrabold px-6 py-4 shadow-[0_4px_0_#d98a00] active:translate-y-0.5 transition cursor-pointer"
              onClick={() => {
                setStep("camera");
                setDonePreviewUrl(null);
                setSubmittedName(null);
                setName("");
              }}
            >
              Scan Another Car
            </button>
          </div>
        </div>
      )}

      <canvas ref={captureRef} className="hidden" />
    </div>
  );
}
