"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  clearLocalGalleryCars,
  listGalleryCars,
  removeGalleryCar,
  subscribeGalleryUpdates,
  type GalleryCar,
} from "@/lib/gallery-client";
import { CartoonRoadMap } from "@/components/CartoonRoadMap";
import {
  ROAD_LANES,
  ROAD_VIEWBOX,
  computeSliceTransform,
  sampleLane,
  type RoadLane,
  type SkyTheme,
} from "@/lib/road-paths";

type CarOnRoad = {
  id: string;
  imageUrl: string;
  displayName?: string;
  demo?: boolean;
  laneIndex: number;
  /** X position in SVG coordinate space (-180 .. 1380) */
  x: number;
  speedMul: number;
  bobPhase: number;
  /** Remaining hop excitement timer (seconds) */
  hopTimer: number;
  /** Optional speech bubble text & remaining time */
  bubbleText?: string;
  bubbleTimer: number;
};

type RenderCar = {
  id: string;
  imageUrl: string;
  displayName?: string;
  demo?: boolean;
  screenX: number;
  screenY: number;
  slopeDeg: number;
  direction: 1 | -1;
  pixelWidth: number;
  zIndex: number;
  bobY: number;
  hopY: number;
  bubbleText?: string;
  laneIndex: number;
};

const HONK_PHRASES = [
  "Beep beep!",
  "Vroom!",
  "Zoom zoom!",
  "Toot toot!",
  "Wheee!",
];

function playCartoonHonk(pitchOffset = 0) {
  if (typeof window === "undefined") return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    const beep = (start: number, dur: number, freq: number) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, start);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.08, start + dur);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.exponentialRampToValueAtTime(0.16, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, start + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + dur + 0.02);
    };

    const baseFreq = 440 + (pitchOffset % 5) * 45;
    beep(now, 0.11, baseFreq);
    beep(now + 0.14, 0.15, baseFreq * 1.18);
    setTimeout(() => {
      ctx.close().catch(() => {});
    }, 500);
  } catch {
    /* ignore audio restrictions */
  }
}

export function ShowcaseScene() {
  const stageWrapperRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const carsRef = useRef<CarOnRoad[]>([]);
  const knownIdsRef = useRef<Set<string>>(new Set());
  const firstLoadRef = useRef(true);
  const rafRef = useRef(0);
  const lastTsRef = useRef(0);

  const [renderCars, setRenderCars] = useState<RenderCar[]>([]);
  const [galleryList, setGalleryList] = useState<GalleryCar[]>([]);
  const [theme, setTheme] = useState<SkyTheme>("day");
  const [speedMode, setSpeedMode] = useState<"pause" | "cruise" | "turbo">("cruise");
  const [soundOn, setSoundOn] = useState(false);
  const [showDemos, setShowDemos] = useState(true);
  const [garageOpen, setGarageOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [welcomeBanner, setWelcomeBanner] = useState<string | null>(null);

  const speedRef = useRef(1);
  useEffect(() => {
    speedRef.current =
      speedMode === "pause" ? 0 : speedMode === "turbo" ? 1.85 : 1;
  }, [speedMode]);

  const soundRef = useRef(soundOn);
  useEffect(() => {
    soundRef.current = soundOn;
  }, [soundOn]);

  const triggerWelcome = useCallback((label: string) => {
    setWelcomeBanner(label);
  }, []);

  useEffect(() => {
    if (!welcomeBanner) return;
    const t = setTimeout(() => setWelcomeBanner(null), 4200);
    return () => clearTimeout(t);
  }, [welcomeBanner]);

  const mergeCars = useCallback(
    (gallery: GalleryCar[], highlightId?: string) => {
      setGalleryList(gallery);
      const existing = new Map(carsRef.current.map((c) => [c.id, c]));
      const next: CarOnRoad[] = gallery.map((c, i) => {
        const old = existing.get(c.id);
        if (old) {
          return {
            ...old,
            imageUrl: c.imageUrl,
            displayName: c.displayName,
            demo: c.demo,
          };
        }

        const isBrandNew =
          !firstLoadRef.current &&
          (!knownIdsRef.current.has(c.id) || c.id === highlightId);

        // Place newly scanned cars right onto the big foreground Parade Expressway!
        const laneIndex = isBrandNew
          ? 2
          : !c.demo
            ? i % 2 === 0
              ? 2
              : 1
            : i % ROAD_LANES.length;

        const lane = ROAD_LANES[laneIndex];
        const startX = isBrandNew
          ? lane.direction === 1
            ? -80
            : ROAD_VIEWBOX.w + 80
          : ((i * 235 + laneIndex * 110) % (ROAD_VIEWBOX.w + 180)) - 90;

        if (isBrandNew) {
          triggerWelcome(c.displayName || "A new coloured car");
          if (soundRef.current) playCartoonHonk(i);
        }

        return {
          id: c.id,
          imageUrl: c.imageUrl,
          displayName: c.displayName,
          demo: c.demo,
          laneIndex,
          x: startX,
          speedMul: 0.85 + ((i * 37) % 35) / 100,
          bobPhase: i * 1.4,
          hopTimer: isBrandNew ? 1.4 : 0,
          bubbleText: isBrandNew ? "Just joined!" : undefined,
          bubbleTimer: isBrandNew ? 3.5 : 0,
        };
      });

      knownIdsRef.current = new Set(gallery.map((g) => g.id));
      firstLoadRef.current = false;
      carsRef.current = next;
    },
    [triggerWelcome]
  );

  useEffect(() => {
    let alive = true;
    async function refresh(newCarId?: string) {
      try {
        const cars = await listGalleryCars({ includeDemo: showDemos });
        if (alive) mergeCars(cars, newCarId);
      } catch {
        /* ignore transient fetch errors */
      }
    }
    void refresh();
    const unsub = subscribeGalleryUpdates((newId) => {
      void refresh(newId);
    });
    const timer = setInterval(() => {
      void refresh();
    }, 4000);
    return () => {
      alive = false;
      unsub();
      clearInterval(timer);
    };
  }, [mergeCars, showDemos]);

  const honkCar = useCallback((id: string) => {
    const idx = carsRef.current.findIndex((c) => c.id === id);
    if (idx < 0) return;
    const car = carsRef.current[idx];
    car.hopTimer = 0.75;
    car.bubbleText =
      HONK_PHRASES[Math.floor(Math.random() * HONK_PHRASES.length)];
    car.bubbleTimer = 2.0;
    if (soundRef.current) playCartoonHonk(idx);
  }, []);

  // Fullscreen listener
  useEffect(() => {
    const onFs = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onFs);
    return () => document.removeEventListener("fullscreenchange", onFs);
  }, []);

  const toggleFullscreen = async () => {
    const el = stageWrapperRef.current;
    if (!el) return;
    try {
      if (!document.fullscreenElement) {
        await el.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      /* fullscreen not supported */
    }
  };

  // Main 60fps road animation loop
  useEffect(() => {
    const tick = (ts: number) => {
      const rawDt = lastTsRef.current ? (ts - lastTsRef.current) / 1000 : 0;
      const dt = Math.min(rawDt, 0.05);
      lastTsRef.current = ts;

      const stage = stageRef.current;
      if (!stage) {
        rafRef.current = requestAnimationFrame(tick);
        return;
      }

      const w = stage.clientWidth;
      const h = stage.clientHeight;
      const { scale, offsetX, offsetY } = computeSliceTransform(w, h);
      const globalSpeed = speedRef.current;

      const wrapMargin = 165;
      const nextRender: RenderCar[] = [];

      for (const car of carsRef.current) {
        const lane: RoadLane = ROAD_LANES[car.laneIndex] ?? ROAD_LANES[2];
        const vx = lane.direction * lane.baseSpeed * car.speedMul * globalSpeed;
        car.x += vx * dt;

        if (lane.direction === 1 && car.x > ROAD_VIEWBOX.w + wrapMargin) {
          car.x = -wrapMargin;
        } else if (lane.direction === -1 && car.x < -wrapMargin) {
          car.x = ROAD_VIEWBOX.w + wrapMargin;
        }

        if (globalSpeed > 0) {
          car.bobPhase += dt * (7.5 + car.speedMul * 2.5) * globalSpeed;
        }
        if (car.hopTimer > 0) car.hopTimer = Math.max(0, car.hopTimer - dt);
        if (car.bubbleTimer > 0) {
          car.bubbleTimer = Math.max(0, car.bubbleTimer - dt);
          if (car.bubbleTimer === 0) car.bubbleText = undefined;
        }

        const { x, y, slopeDeg } = sampleLane(lane, car.x);
        const screenX = offsetX + x * scale;
        const screenY = offsetY + y * scale;
        const pixelWidth = 152 * lane.scale * scale;
        const bobY = globalSpeed > 0 ? Math.sin(car.bobPhase) * 2.2 * scale : 0;
        const hopY =
          car.hopTimer > 0
            ? -Math.abs(Math.sin((car.hopTimer / 0.75) * Math.PI * 2)) *
              24 *
              scale
            : 0;

        nextRender.push({
          id: car.id,
          imageUrl: car.imageUrl,
          displayName: car.displayName,
          demo: car.demo,
          screenX,
          screenY,
          slopeDeg,
          direction: lane.direction,
          pixelWidth,
          zIndex: lane.zIndex,
          bobY,
          hopY,
          bubbleText: car.bubbleText,
          laneIndex: car.laneIndex,
        });
      }

      setRenderCars(nextRender);
      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafRef.current);
  }, []);

  const scannedCount = galleryList.filter((c) => !c.demo).length;

  return (
    <div ref={stageWrapperRef} className={isFullscreen ? "bg-slate-950 h-screen w-screen flex flex-col" : "space-y-4"}>
      {/* Control Toolbar */}
      <div
        className={`flex flex-wrap items-center justify-between gap-2.5 ${
          isFullscreen
            ? "absolute top-4 left-4 right-4 z-50 rounded-2xl bg-slate-900/65 backdrop-blur-md px-4 py-2.5 text-white"
            : "rounded-2xl bg-white/90 backdrop-blur-sm px-4 py-3 shadow-md ring-1 ring-slate-200/80"
        }`}
      >
        {/* Sky theme switcher */}
        <div className="flex items-center gap-1.5" role="group" aria-label="Sky theme">
          {(
            [
              { id: "day", label: "Sunny Day" },
              { id: "sunset", label: "Sunset" },
              { id: "night", label: "Starry Night" },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              id={`theme-btn-${t.id}`}
              type="button"
              onClick={() => setTheme(t.id)}
              className={`rounded-full px-3 py-1.5 text-xs font-extrabold transition cursor-pointer ${
                theme === t.id
                  ? "bg-amber-400 text-amber-950 shadow-sm"
                  : isFullscreen
                    ? "bg-white/15 text-white hover:bg-white/25"
                    : "bg-slate-100 text-slate-700 hover:bg-slate-200"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Speed & Interactive Controls */}
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: "cruise", label: "Cruise" },
              { id: "turbo", label: "Turbo" },
              { id: "pause", label: "Pause" },
            ] as const
          ).map((s) => (
            <button
              key={s.id}
              id={`speed-btn-${s.id}`}
              type="button"
              onClick={() => setSpeedMode(s.id)}
              className={`rounded-full px-3 py-1.5 text-xs font-extrabold transition cursor-pointer ${
                speedMode === s.id
                  ? "bg-slate-900 text-white"
                  : isFullscreen
                    ? "bg-white/15 text-white hover:bg-white/25"
                    : "bg-slate-100 text-slate-700 hover:bg-slate-200"
              }`}
            >
              {s.label}
            </button>
          ))}

          <button
            id="sound-toggle-btn"
            type="button"
            onClick={() => {
              const next = !soundOn;
              setSoundOn(next);
              if (next) playCartoonHonk(2);
            }}
            className={`rounded-full px-3 py-1.5 text-xs font-extrabold transition cursor-pointer ${
              soundOn
                ? "bg-emerald-500 text-white"
                : isFullscreen
                  ? "bg-white/15 text-white hover:bg-white/25"
                  : "bg-slate-100 text-slate-700 hover:bg-slate-200"
            }`}
          >
            {soundOn ? "Honk Sound: On" : "Honk Sound: Off"}
          </button>

          <button
            id="garage-toggle-btn"
            type="button"
            onClick={() => setGarageOpen((v) => !v)}
            className={`rounded-full px-3 py-1.5 text-xs font-extrabold transition cursor-pointer ${
              garageOpen
                ? "bg-rose-500 text-white"
                : isFullscreen
                  ? "bg-white/15 text-white hover:bg-white/25"
                  : "bg-rose-100 text-rose-800 hover:bg-rose-200"
            }`}
          >
            Garage ({galleryList.length})
          </button>

          <button
            id="fullscreen-btn"
            type="button"
            onClick={toggleFullscreen}
            className={`rounded-full px-3 py-1.5 text-xs font-extrabold transition cursor-pointer ${
              isFullscreen
                ? "bg-white text-slate-900"
                : "bg-sky-100 text-sky-900 hover:bg-sky-200"
            }`}
          >
            {isFullscreen ? "Exit Fullscreen" : "Projector Mode"}
          </button>
        </div>
      </div>

      {/* Animated Road Showcase Stage */}
      <div
        ref={stageRef}
        className={`relative w-full overflow-hidden select-none ${
          isFullscreen
            ? "flex-1"
            : "h-[min(74vh,600px)] min-h-[380px] rounded-3xl shadow-2xl border-4 border-white/90 bg-sky-200"
        }`}
        aria-label="Animated coloured car road showcase"
      >
        <CartoonRoadMap theme={theme} />

        {/* Subtle interactive tip */}
        <div className="absolute top-3 left-3 z-40 pointer-events-none">
          <span className="inline-block rounded-full bg-slate-900/55 backdrop-blur-sm text-white text-xs font-bold px-3.5 py-1.5">
            Tap any car to honk! · {galleryList.length} on the road
            {scannedCount > 0 ? ` (${scannedCount} scanned)` : ""}
          </span>
        </div>

        {/* New Car Grand Arrival Banner */}
        {welcomeBanner && (
          <div className="absolute top-14 left-1/2 -translate-x-1/2 z-50 pointer-events-none animate-bounce">
            <div className="rounded-full bg-amber-300 text-amber-950 font-extrabold text-sm sm:text-base px-6 py-2.5 shadow-xl ring-4 ring-white/90 whitespace-nowrap">
              Welcome to the parade, {welcomeBanner}!
            </div>
          </div>
        )}

        {/* Animated Cars */}
        {renderCars.map((car) => {
          const isNight = theme === "night";
          const isSunset = theme === "sunset";
          // Flip car cleanly for right-to-left lane; wheels always stay on the asphalt!
          const flipScale = car.direction === -1 ? -1 : 1;
          const tiltDeg = car.slopeDeg;

          return (
            <button
              key={car.id}
              type="button"
              onClick={() => honkCar(car.id)}
              title={`Click to honk ${car.displayName ?? "this car"}!`}
              className="absolute cursor-pointer focus:outline-none group"
              style={{
                left: car.screenX,
                top: car.screenY,
                zIndex: car.zIndex,
                transform: `translate(-50%, -94%) translateY(${(car.bobY + car.hopY).toFixed(1)}px)`,
              }}
            >
              {/* Speech bubble on honk or arrival */}
              {car.bubbleText && (
                <span className="absolute -top-9 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-white text-slate-900 text-xs font-extrabold px-3 py-1 shadow-lg ring-2 ring-amber-400">
                  {car.bubbleText}
                </span>
              )}

              {/* Driver name badge */}
              {car.displayName && (
                <span className="block mx-auto mb-0.5 w-fit max-w-[140px] truncate rounded-full bg-white/90 text-slate-800 text-[11px] font-extrabold px-2.5 py-0.5 shadow-sm ring-1 ring-slate-900/10">
                  {car.displayName}
                </span>
              )}

              {/* Car body container tilted along road slope */}
              <div
                className="relative"
                style={{
                  width: car.pixelWidth,
                  transform: `rotate(${tiltDeg.toFixed(2)}deg)`,
                  transformOrigin: "50% 90%",
                }}
              >
                {/* Grounded contact shadow on the asphalt */}
                <div
                  aria-hidden
                  className="absolute bottom-0.5 left-[10%] right-[10%] h-2.5 rounded-full bg-slate-950/35 blur-[2px]"
                  style={{
                    transform: `scale(${car.hopY < -4 ? 0.78 : 1})`,
                  }}
                />

                {/* Headlight beam cone for night/sunset driving */}
                {(isNight || isSunset) && (
                  <div
                    aria-hidden
                    className="pointer-events-none absolute top-[45%] h-[42%] w-[75%]"
                    style={{
                      left: car.direction === 1 ? "84%" : undefined,
                      right: car.direction === -1 ? "84%" : undefined,
                      background:
                        car.direction === 1
                          ? "linear-gradient(90deg, rgba(254,240,138,0.62) 0%, rgba(254,240,138,0) 100%)"
                          : "linear-gradient(270deg, rgba(254,240,138,0.62) 0%, rgba(254,240,138,0) 100%)",
                      clipPath:
                        car.direction === 1
                          ? "polygon(0 28%, 100% 0, 100% 100%, 0 72%)"
                          : "polygon(100% 28%, 0 0, 0 100%, 100% 72%)",
                      opacity: isNight ? 0.9 : 0.45,
                    }}
                  />
                )}

                {/* Tiny exhaust puff behind rear */}
                {speedMode !== "pause" && (
                  <span
                    aria-hidden
                    className="pointer-events-none absolute bottom-[18%] w-3 h-3 rounded-full bg-white/70 blur-[1px] showcase-puff"
                    style={{
                      left: car.direction === 1 ? "-8%" : undefined,
                      right: car.direction === -1 ? "-8%" : undefined,
                    }}
                  />
                )}

                <img
                  src={car.imageUrl}
                  alt={car.displayName ?? "Coloured car"}
                  draggable={false}
                  className="relative w-full h-auto block drop-shadow-[0_4px_6px_rgba(15,23,42,0.28)] group-hover:brightness-105 transition-[filter]"
                  style={{
                    transform: `scaleX(${flipScale})`,
                  }}
                />
              </div>
            </button>
          );
        })}

        {/* Empty state when user hid demos and hasn't scanned yet */}
        {renderCars.length === 0 && (
          <div className="absolute inset-0 z-40 flex items-center justify-center p-4">
            <div className="rounded-3xl bg-white/92 backdrop-blur-md px-6 py-5 text-center shadow-xl max-w-sm space-y-3">
              <p className="text-lg font-extrabold text-slate-800">
                The road is wide open!
              </p>
              <p className="text-sm text-slate-600">
                Scan your first coloured paper car or turn Demo Cars back on in
                the Garage.
              </p>
              <div className="flex gap-2 justify-center">
                <Link
                  href="/scan"
                  className="rounded-xl bg-rose-500 text-white font-extrabold text-sm px-5 py-2.5"
                >
                  Scan a Car
                </Link>
                {!showDemos && (
                  <button
                    type="button"
                    onClick={() => setShowDemos(true)}
                    className="rounded-xl bg-slate-100 text-slate-800 font-bold text-sm px-4 py-2.5 cursor-pointer"
                  >
                    Show Demo Cars
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Collapsible Garage / Car Manager Panel */}
      {garageOpen && !isFullscreen && (
        <div className="rounded-3xl bg-white/95 backdrop-blur-sm p-5 shadow-xl ring-1 ring-slate-200/80 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-extrabold text-slate-900">
                Parade Garage
              </h2>
              <p className="text-xs text-slate-500">
                Click any car to make it honk on the road, or manage your scanned cars.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                id="toggle-demos-btn"
                type="button"
                onClick={() => setShowDemos((v) => !v)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-extrabold transition cursor-pointer ${
                  showDemos
                    ? "bg-amber-100 text-amber-900"
                    : "bg-slate-100 text-slate-600"
                }`}
              >
                {showDemos ? "✓ Demo Cars Shown" : "Demo Cars Hidden"}
              </button>
              {scannedCount > 0 && (
                <button
                  id="clear-scans-btn"
                  type="button"
                  onClick={() => clearLocalGalleryCars()}
                  className="rounded-full bg-rose-50 hover:bg-rose-100 text-rose-700 px-3.5 py-1.5 text-xs font-extrabold cursor-pointer"
                >
                  Clear My Scans ({scannedCount})
                </button>
              )}
              <Link
                href="/scan"
                className="rounded-full bg-rose-500 hover:bg-rose-600 text-white px-4 py-1.5 text-xs font-extrabold"
              >
                + Scan New Car
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
            {galleryList.map((car) => (
              <div
                key={car.id}
                className="rounded-2xl border border-slate-200 bg-slate-50/70 p-3 flex flex-col items-center justify-between gap-2"
              >
                <button
                  type="button"
                  onClick={() => honkCar(car.id)}
                  className="w-full cursor-pointer group"
                >
                  <img
                    src={car.imageUrl}
                    alt={car.displayName ?? "Coloured car"}
                    className="h-16 w-full object-contain group-hover:scale-105 transition"
                  />
                  <span className="mt-1.5 block text-xs font-extrabold text-slate-800 truncate">
                    {car.displayName ?? "Unnamed Car"}
                  </span>
                </button>
                <div className="flex items-center justify-between w-full text-[10px]">
                  <span
                    className={`rounded-full px-2 py-0.5 font-bold ${
                      car.demo
                        ? "bg-sky-100 text-sky-800"
                        : "bg-emerald-100 text-emerald-800"
                    }`}
                  >
                    {car.demo ? "Demo" : "Scanned"}
                  </span>
                  {!car.demo && (
                    <button
                      type="button"
                      onClick={() => removeGalleryCar(car.id)}
                      className="text-rose-600 hover:underline font-bold cursor-pointer"
                    >
                      Remove
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
