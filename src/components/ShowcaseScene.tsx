"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  addGalleryCar,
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
import { VEHICLE_TEMPLATES } from "@/lib/car-svg";
import { renderDemoCarCutoutBlob } from "@/lib/canvas-extract";

type CarOnRoad = {
  id: string;
  imageUrl: string;
  displayName?: string;
  demo?: boolean;
  laneIndex: number;
  x: number;
  speedMul: number;
  bobPhase: number;
  hopTimer: number;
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

export function ShowcaseScene({
  onGoToScan,
  onGoToDemoBuilder,
}: {
  onGoToScan?: () => void;
  onGoToDemoBuilder?: () => void;
} = {}) {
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
  const [spawningDemo, setSpawningDemo] = useState(false);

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

  const spawnSurpriseDemoCar = useCallback(async () => {
    setSpawningDemo(true);
    try {
      const tpl =
        VEHICLE_TEMPLATES[Math.floor(Math.random() * VEHICLE_TEMPLATES.length)];
      const bodyChoices = ["#ff4d73", "#fb7124", "#ffb703", "#10b981", "#00a8e8", "#a855f7"];
      const accentChoices = ["#fde047", "#7dd3fc", "#ff9ebb", "#34d399", "#fb923c"];
      const body = bodyChoices[Math.floor(Math.random() * bodyChoices.length)];
      const accent = accentChoices[Math.floor(Math.random() * accentChoices.length)];
      const blob = await renderDemoCarCutoutBlob({
        templateId: tpl.id,
        palette: { ...tpl.demoPalette, body, accent, tire: "#372f63" },
      });
      await addGalleryCar(blob, `${tpl.defaultDriverName} Demo`);
    } finally {
      setSpawningDemo(false);
    }
  }, []);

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
    <div
      ref={stageWrapperRef}
      className={
        isFullscreen
          ? "bg-[#1b1640] h-screen w-screen flex flex-col"
          : "space-y-4"
      }
    >
      {/* Step 4 Quick Guide Strip (hidden in fullscreen) */}
      {!isFullscreen && (
        <div className="studio-card-mint rounded-3xl p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="inline-block rounded-full bg-[#10b981] text-[#fffdf5] text-xs font-extrabold uppercase tracking-wider px-3 py-0.5 mb-1">
              Step 4 · Road Parade
            </span>
            <h2 className="text-lg sm:text-xl font-bold text-[#271b4a]">
              Tap Any Car to Honk &amp; Jump · Add More Demo or Scanned Cars Anytime!
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              id="spawn-demo-car-btn"
              type="button"
              disabled={spawningDemo}
              onClick={spawnSurpriseDemoCar}
              className="rounded-2xl bg-[#ffb703] hover:bg-[#f5a800] text-[#271b4a] font-extrabold text-xs sm:text-sm px-4 py-2.5 shadow-[0_3px_0_#c98200] active:translate-y-0.5 disabled:opacity-50 transition cursor-pointer"
            >
              {spawningDemo ? "Adding…" : "+ Add Surprise Demo Car"}
            </button>
            {onGoToDemoBuilder && (
              <button
                type="button"
                onClick={onGoToDemoBuilder}
                className="rounded-2xl bg-[#ff4d73] hover:bg-[#e63962] text-[#fffdf5] font-extrabold text-xs sm:text-sm px-4 py-2.5 shadow-[0_3px_0_#b81d46] active:translate-y-0.5 transition cursor-pointer"
              >
                Paint Custom Demo Car
              </button>
            )}
          </div>
        </div>
      )}

      {/* Control Toolbar */}
      <div
        className={`flex flex-wrap items-center justify-between gap-2.5 ${
          isFullscreen
            ? "absolute top-4 left-4 right-4 z-50 rounded-2xl bg-[#261e52]/75 backdrop-blur-md px-4 py-2.5 text-[#fff8e7]"
            : "studio-card rounded-2xl px-4 py-3"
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
                  ? "bg-[#ffb703] text-[#271b4a] shadow-sm"
                  : isFullscreen
                    ? "bg-[#fff8e7]/15 text-[#fff8e7] hover:bg-[#fff8e7]/25"
                    : "bg-[#fff3d6] text-[#8c4308] hover:bg-[#ffe5a8]"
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
                  ? "bg-[#fb7124] text-[#fffdf5]"
                  : isFullscreen
                    ? "bg-[#fff8e7]/15 text-[#fff8e7] hover:bg-[#fff8e7]/25"
                    : "bg-[#ffeedd] text-[#9a4604] hover:bg-[#ffdcba]"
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
                ? "bg-[#10b981] text-[#fffdf5]"
                : isFullscreen
                  ? "bg-[#fff8e7]/15 text-[#fff8e7] hover:bg-[#fff8e7]/25"
                  : "bg-[#e7fcf2] text-[#066e4c] hover:bg-[#cbf7e2]"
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
                ? "bg-[#ff4d73] text-[#fffdf5]"
                : isFullscreen
                  ? "bg-[#fff8e7]/15 text-[#fff8e7] hover:bg-[#fff8e7]/25"
                  : "bg-[#ffe8ee] text-[#b4234a] hover:bg-[#ffd4df]"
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
                ? "bg-[#ffd166] text-[#271b4a]"
                : "bg-[#e3f6ff] text-[#056092] hover:bg-[#c8ecff]"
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
            : "h-[min(74vh,600px)] min-h-[380px] rounded-3xl shadow-2xl border-4 border-[#ffd166] bg-[#9ce0ff]"
        }`}
        aria-label="Animated coloured car road showcase"
      >
        <CartoonRoadMap theme={theme} />

        {/* Interactive tip */}
        <div className="absolute top-3 left-3 z-40 pointer-events-none">
          <span className="inline-block rounded-full bg-[#271b4a]/75 backdrop-blur-sm text-[#fff8e7] text-xs font-extrabold px-3.5 py-1.5 border border-[#ffd166]/50">
            Tap any car to honk! · {galleryList.length} on the road
            {scannedCount > 0 ? ` (${scannedCount} custom)` : ""}
          </span>
        </div>

        {/* New Car Grand Arrival Banner */}
        {welcomeBanner && (
          <div className="absolute top-14 left-1/2 -translate-x-1/2 z-50 pointer-events-none animate-bounce">
            <div className="rounded-full bg-[#ffd166] text-[#271b4a] font-extrabold text-sm sm:text-base px-6 py-2.5 shadow-xl ring-4 ring-[#fffdf5] whitespace-nowrap">
              Welcome to the parade, {welcomeBanner}!
            </div>
          </div>
        )}

        {/* Animated Cars */}
        {renderCars.map((car) => {
          const isNight = theme === "night";
          const isSunset = theme === "sunset";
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
              {car.bubbleText && (
                <span className="absolute -top-9 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-[#fffdf5] text-[#271b4a] text-xs font-extrabold px-3 py-1 shadow-lg ring-2 ring-[#ffb703]">
                  {car.bubbleText}
                </span>
              )}

              {car.displayName && (
                <span className="block mx-auto mb-0.5 w-fit max-w-[140px] truncate rounded-full bg-[#fff8e7]/95 text-[#271b4a] text-[11px] font-extrabold px-2.5 py-0.5 shadow-sm ring-1 ring-[#ffb703]/60">
                  {car.displayName}
                </span>
              )}

              <div
                className="relative"
                style={{
                  width: car.pixelWidth,
                  transform: `rotate(${tiltDeg.toFixed(2)}deg)`,
                  transformOrigin: "50% 90%",
                }}
              >
                <div
                  aria-hidden
                  className="absolute bottom-0.5 left-[10%] right-[10%] h-2.5 rounded-full bg-[#271b4a]/35 blur-[2px]"
                  style={{
                    transform: `scale(${car.hopY < -4 ? 0.78 : 1})`,
                  }}
                />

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

                {speedMode !== "pause" && (
                  <span
                    aria-hidden
                    className="pointer-events-none absolute bottom-[18%] w-3 h-3 rounded-full bg-[#fff8e7]/75 blur-[1px] showcase-puff"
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
                  className="relative w-full h-auto block drop-shadow-[0_4px_6px_rgba(39,27,74,0.28)] group-hover:brightness-105 transition-[filter]"
                  style={{
                    transform: `scaleX(${flipScale})`,
                  }}
                />
              </div>
            </button>
          );
        })}

        {/* Empty state */}
        {renderCars.length === 0 && (
          <div className="absolute inset-0 z-40 flex items-center justify-center p-4">
            <div className="studio-card rounded-3xl px-6 py-5 text-center shadow-xl max-w-sm space-y-3">
              <p className="text-lg font-extrabold text-[#271b4a]">
                The road is wide open!
              </p>
              <p className="text-sm text-[#5a4b82]">
                Scan your first coloured car or turn Demo Cars back on!
              </p>
              <div className="flex gap-2 justify-center">
                {onGoToScan ? (
                  <button
                    type="button"
                    onClick={onGoToScan}
                    className="rounded-xl bg-[#ff4d73] text-[#fffdf5] font-extrabold text-sm px-5 py-2.5 cursor-pointer"
                  >
                    Scan a Car
                  </button>
                ) : (
                  <Link
                    href="/scan"
                    className="rounded-xl bg-[#ff4d73] text-[#fffdf5] font-extrabold text-sm px-5 py-2.5"
                  >
                    Scan a Car
                  </Link>
                )}
                {!showDemos && (
                  <button
                    type="button"
                    onClick={() => setShowDemos(true)}
                    className="rounded-xl bg-[#ffd166] text-[#271b4a] font-extrabold text-sm px-4 py-2.5 cursor-pointer"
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
        <div className="studio-card rounded-3xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-lg font-extrabold text-[#271b4a]">
                Parade Garage
              </h3>
              <p className="text-xs text-[#5a4b82]">
                Click any car to make it honk on the road, or manage your custom &amp; demo cars.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                id="toggle-demos-btn"
                type="button"
                onClick={() => setShowDemos((v) => !v)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-extrabold transition cursor-pointer ${
                  showDemos
                    ? "bg-[#ffd166] text-[#271b4a]"
                    : "bg-[#ffeedd] text-[#9a4604]"
                }`}
              >
                {showDemos ? "✓ Demo Cars Shown" : "Demo Cars Hidden"}
              </button>
              {scannedCount > 0 && (
                <button
                  id="clear-scans-btn"
                  type="button"
                  onClick={() => clearLocalGalleryCars()}
                  className="rounded-full bg-[#ffe8ee] hover:bg-[#ffd4df] text-[#b4234a] px-3.5 py-1.5 text-xs font-extrabold cursor-pointer"
                >
                  Clear My Cars ({scannedCount})
                </button>
              )}
              {onGoToScan ? (
                <button
                  type="button"
                  onClick={onGoToScan}
                  className="rounded-full bg-[#ff4d73] hover:bg-[#e63962] text-[#fffdf5] px-4 py-1.5 text-xs font-extrabold cursor-pointer"
                >
                  + Scan New Car
                </button>
              ) : (
                <Link
                  href="/scan"
                  className="rounded-full bg-[#ff4d73] hover:bg-[#e63962] text-[#fffdf5] px-4 py-1.5 text-xs font-extrabold"
                >
                  + Scan New Car
                </Link>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
            {galleryList.map((car) => (
              <div
                key={car.id}
                className="rounded-2xl border-2 border-[#ffd8a8] bg-[#fffdf7] p-3 flex flex-col items-center justify-between gap-2"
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
                  <span className="mt-1.5 block text-xs font-extrabold text-[#271b4a] truncate">
                    {car.displayName ?? "Unnamed Car"}
                  </span>
                </button>
                <div className="flex items-center justify-between w-full text-[10px]">
                  <span
                    className={`rounded-full px-2 py-0.5 font-extrabold ${
                      car.demo
                        ? "bg-[#dff4ff] text-[#056092]"
                        : "bg-[#dcfce7] text-[#066e4c]"
                    }`}
                  >
                    {car.demo ? "Demo" : "Custom"}
                  </span>
                  {!car.demo && (
                    <button
                      type="button"
                      onClick={() => removeGalleryCar(car.id)}
                      className="text-[#d92652] hover:underline font-extrabold cursor-pointer"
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
