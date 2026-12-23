"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  canvasToPngBlob,
  extractCarFromCanvas,
  generateSamplePaperPhotoCanvas,
} from "@/lib/canvas-extract";
import { addGalleryCar } from "@/lib/gallery-client";

type Step = "camera" | "preview" | "done";

const CAMERA_CROP_GUIDE = { x: 0.06, y: 0.1, w: 0.88, h: 0.8 };

export function ScanClient() {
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
          "Camera is not available in this browser. Use Upload Photo or Try Sample Sheet below!"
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
            "Camera access is unavailable or blocked. You can still Upload a photo or Try a sample colouring sheet below."
          );
        }
      }
    }
    if (step === "camera") start();
    return () => {
      cancelled = true;
      stopCamera();
    };
  }, [step, facingMode, stopCamera]);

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

  /** Run extraction against captureRef and draw directly if preview canvas is mounted. */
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

  // Draw the cached cutout onto the preview canvas once step === "preview" mounts or Undo Erase is clicked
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
      if (suggestedName && !name) {
        setName(suggestedName);
      }

      const ok = computeExtraction(initialOpts);
      setLoading(false);
      if (ok) {
        stopCamera();
        setStep("preview");
      }
    },
    [computeExtraction, name, stopCamera]
  );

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
        e instanceof Error ? e.message : "Could not create sample colouring sheet."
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
    <div className="max-w-2xl mx-auto px-4 py-8">
      <div className="text-center mb-6">
        <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight mb-2">
          Scan Your Coloured Car
        </h1>
        <p className="text-slate-600 text-sm sm:text-base max-w-lg mx-auto">
          Hold your coloured paper flat in bright light. Our in-browser scanner
          removes the paper background and puts your car straight onto the road!
        </p>
      </div>

      {/* Step progress bar */}
      <div className="flex items-center justify-center gap-2 mb-6 text-xs font-extrabold">
        {(
          [
            { id: "camera", label: "1. Capture Paper" },
            { id: "preview", label: "2. Cut Out & Name" },
            { id: "done", label: "3. Drive!" },
          ] as const
        ).map((s, idx) => {
          const active = step === s.id;
          const passed =
            (step === "preview" && idx === 0) || (step === "done" && idx < 2);
          return (
            <div key={s.id} className="flex items-center gap-2">
              <span
                className={`rounded-full px-3 py-1 transition ${
                  active
                    ? "bg-rose-500 text-white shadow-sm"
                    : passed
                      ? "bg-emerald-100 text-emerald-800"
                      : "bg-white/70 text-slate-400"
                }`}
              >
                {s.label}
              </span>
              {idx < 2 && <span className="text-slate-300">→</span>}
            </div>
          );
        })}
      </div>

      {error && (
        <div
          className="mb-5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-sm font-semibold px-4 py-3"
          role="alert"
        >
          {error}
        </div>
      )}

      {/* STEP 1: CAMERA / UPLOAD / SAMPLE */}
      {step === "camera" && (
        <div className="rounded-3xl bg-white/90 backdrop-blur-sm p-4 sm:p-6 shadow-xl ring-1 ring-slate-200/80 space-y-4">
          <div className="relative rounded-2xl overflow-hidden bg-slate-900 aspect-[4/3] ring-4 ring-rose-200/80">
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
                <div className="relative w-[88%] h-[80%] rounded-2xl border-2 border-dashed border-white/80 shadow-[0_0_0_9999px_rgba(15,23,42,0.32)]">
                  <span className="absolute -top-0.5 -left-0.5 w-6 h-6 border-t-4 border-l-4 border-amber-300 rounded-tl-xl" />
                  <span className="absolute -top-0.5 -right-0.5 w-6 h-6 border-t-4 border-r-4 border-amber-300 rounded-tr-xl" />
                  <span className="absolute -bottom-0.5 -left-0.5 w-6 h-6 border-b-4 border-l-4 border-amber-300 rounded-bl-xl" />
                  <span className="absolute -bottom-0.5 -right-0.5 w-6 h-6 border-b-4 border-r-4 border-amber-300 rounded-br-xl" />
                  <span className="absolute bottom-2 left-1/2 -translate-x-1/2 rounded-full bg-slate-900/75 px-3 py-1 text-[11px] font-bold text-white whitespace-nowrap">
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
                className="absolute top-3 right-3 rounded-full bg-slate-900/70 hover:bg-slate-900 text-white text-xs font-bold px-3 py-1.5 backdrop-blur-sm cursor-pointer"
              >
                Switch Camera
              </button>
            )}

            {/* Fallback overlay when camera is unavailable */}
            {!cameraReady && (
              <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center bg-slate-900/85 text-white">
                <p className="text-base font-extrabold mb-1">
                  {cameraError ? "Camera Not Active" : "Starting Camera…"}
                </p>
                <p className="text-xs text-slate-300 max-w-xs leading-relaxed">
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
            className="w-full rounded-2xl bg-rose-500 hover:bg-rose-600 text-white font-extrabold text-base py-4 shadow-[0_4px_0_#be123c] active:translate-y-0.5 active:shadow-[0_2px_0_#be123c] disabled:opacity-45 disabled:shadow-none transition cursor-pointer"
          >
            {loading ? "Cutting out car…" : "Snap & Cut Out Car"}
          </button>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <label
              htmlFor="upload-car-photo"
              className="flex items-center justify-center gap-2 rounded-2xl bg-amber-100 hover:bg-amber-200 text-amber-950 font-extrabold text-sm py-3.5 px-4 cursor-pointer transition text-center"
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
              className="rounded-2xl bg-sky-100 hover:bg-sky-200 text-sky-950 font-extrabold text-sm py-3.5 px-4 transition cursor-pointer disabled:opacity-50"
            >
              Try Sample Coloured Sheet
            </button>
          </div>

          <p className="text-center text-xs text-slate-500">
            Need a colouring sheet first?{" "}
            <Link href="/print" className="text-rose-600 font-bold underline">
              Print one here
            </Link>
            .
          </p>
        </div>
      )}

      {/* STEP 2: LIVE CUTOUT PREVIEW & POLISH */}
      {step === "preview" && (
        <div className="rounded-3xl bg-white/95 backdrop-blur-sm p-4 sm:p-6 shadow-xl ring-1 ring-slate-200/80 space-y-5">
          {/* Transparent checkerboard preview */}
          <div className="relative">
            <div
              className={`rounded-2xl p-4 min-h-[240px] sm:min-h-[280px] flex items-center justify-center ring-4 ${
                eraserMode ? "ring-rose-400" : "ring-amber-200"
              }`}
              style={{
                backgroundImage:
                  "linear-gradient(45deg,#e2e8f0 25%,transparent 25%),linear-gradient(-45deg,#e2e8f0 25%,transparent 25%),linear-gradient(45deg,transparent 75%,#e2e8f0 75%),linear-gradient(-45deg,transparent 75%,#e2e8f0 75%)",
                backgroundSize: "18px 18px",
                backgroundPosition: "0 0, 0 9px, 9px -9px, -9px 0px",
                backgroundColor: "#f8fafc",
              }}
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
              <p className="mt-2 text-center text-xs font-bold text-rose-600">
                Magic Eraser active — drag over any stray paper spots to wipe them away!
              </p>
            )}
          </div>

          {/* Live tuning controls */}
          <div className="rounded-2xl bg-slate-50 border border-slate-200/80 p-4 space-y-3.5">
            <div>
              <div className="flex items-center justify-between text-xs font-extrabold text-slate-700 mb-1.5">
                <label htmlFor="sensitivity-slider">Paper Cleanup Strength</label>
                <span className="text-rose-600">{sensitivity}%</span>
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
                className="w-full accent-rose-500 cursor-pointer"
              />
              <div className="flex justify-between text-[11px] text-slate-400 font-semibold">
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
                className={`rounded-full px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                  keepInteriorWhite
                    ? "bg-slate-900 text-white"
                    : "bg-white text-slate-600 ring-1 ring-slate-200"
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
                className={`rounded-full px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                  boostColors
                    ? "bg-amber-400 text-amber-950"
                    : "bg-white text-slate-600 ring-1 ring-slate-200"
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
                className="rounded-full bg-white hover:bg-slate-100 text-slate-700 ring-1 ring-slate-200 px-3 py-1.5 text-xs font-bold transition cursor-pointer"
              >
                Flip Left ↔ Right
              </button>

              <button
                id="rotate-car-btn"
                type="button"
                onClick={() =>
                  updateOptionAndExtract({ rotateTurns: (rotateTurns + 1) % 4 })
                }
                className="rounded-full bg-white hover:bg-slate-100 text-slate-700 ring-1 ring-slate-200 px-3 py-1.5 text-xs font-bold transition cursor-pointer"
              >
                Rotate 90°
              </button>

              <button
                id="eraser-tool-btn"
                type="button"
                onClick={() => setEraserMode((v) => !v)}
                className={`rounded-full px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                  eraserMode
                    ? "bg-rose-500 text-white"
                    : "bg-white hover:bg-slate-100 text-slate-700 ring-1 ring-slate-200"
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
                  className="rounded-full bg-rose-50 text-rose-700 px-3 py-1.5 text-xs font-bold cursor-pointer"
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
              className="block text-xs font-extrabold uppercase tracking-wider text-slate-500 mb-1.5"
            >
              Driver&apos;s Name (shown above your car)
            </label>
            <input
              id="driver-name-input"
              type="text"
              placeholder="e.g. Maya's Turbo Car"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-2xl border-2 border-slate-200 focus:border-rose-400 focus:outline-none px-4 py-3 text-base font-bold text-slate-800 bg-white"
              maxLength={32}
            />
          </div>

          {/* Submit actions */}
          <div className="flex gap-3">
            <button
              id="retake-btn"
              type="button"
              className="flex-1 rounded-2xl border-2 border-slate-200 hover:bg-slate-50 py-3.5 font-extrabold text-slate-700 transition cursor-pointer"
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
              className="flex-[1.5] rounded-2xl bg-emerald-500 hover:bg-emerald-600 text-white font-extrabold py-3.5 shadow-[0_4px_0_#047857] active:translate-y-0.5 active:shadow-[0_2px_0_#047857] disabled:opacity-50 transition cursor-pointer"
            >
              {loading ? "Launching…" : "Send to Road Showcase!"}
            </button>
          </div>
        </div>
      )}

      {/* STEP 3: CELEBRATION */}
      {step === "done" && (
        <div className="rounded-3xl bg-white/95 backdrop-blur-sm p-6 sm:p-8 shadow-xl ring-1 ring-emerald-200 text-center space-y-5">
          <div className="inline-block rounded-full bg-emerald-100 text-emerald-800 text-xs font-extrabold uppercase tracking-wider px-4 py-1">
            Car Ready to Roll
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
            {submittedName} is on the road!
          </h2>

          {donePreviewUrl && (
            <div className="relative mx-auto max-w-sm rounded-2xl bg-gradient-to-b from-sky-100 via-sky-50 to-slate-600 pt-6 pb-4 px-6 overflow-hidden">
              <img
                src={donePreviewUrl}
                alt={submittedName ?? "Scanned car"}
                className="mx-auto max-h-36 w-auto drop-shadow-lg animate-[bounce-gentle_1.4s_ease-in-out_infinite]"
              />
              <div className="mt-2 h-1.5 w-full border-t-2 border-dashed border-amber-300/90" />
            </div>
          )}

          <div className="flex flex-col sm:flex-row gap-3 justify-center pt-2">
            <Link
              id="open-showcase-link"
              href="/showcase"
              className="rounded-2xl bg-rose-500 hover:bg-rose-600 text-white font-extrabold px-8 py-4 shadow-[0_4px_0_#be123c] active:translate-y-0.5 transition"
            >
              Watch on Road Showcase
            </Link>
            <button
              id="scan-another-btn"
              type="button"
              className="rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-extrabold px-6 py-4 transition cursor-pointer"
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
