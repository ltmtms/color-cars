/** Browser gallery: static demo manifest + local scans synced across tabs via localStorage & BroadcastChannel. */

export type GalleryCar = {
  id: string;
  imageUrl: string;
  displayName?: string;
  createdAt: string;
  demo?: boolean;
};

export const STORAGE_KEY = "color-cars-gallery-v1";
export const GALLERY_UPDATE_EVENT = "color-cars-gallery-update";
const CHANNEL_NAME = "color-cars-parade-v1";

export function publicBasePath(): string {
  return process.env.NEXT_PUBLIC_BASE_PATH ?? "";
}

export function assetUrl(path: string): string {
  const base = publicBasePath();
  const p = path.startsWith("/") ? path : `/${path}`;
  return `${base}${p}`;
}

function broadcastUpdate(newCarId?: string) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(
    new CustomEvent(GALLERY_UPDATE_EVENT, { detail: { newCarId } })
  );
  if (typeof BroadcastChannel !== "undefined") {
    try {
      const ch = new BroadcastChannel(CHANNEL_NAME);
      ch.postMessage({ type: "update", newCarId });
      ch.close();
    } catch {
      /* ignore channel errors in restricted contexts */
    }
  }
}

export function subscribeGalleryUpdates(
  onUpdate: (newCarId?: string) => void
): () => void {
  if (typeof window === "undefined") return () => {};

  const onStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY) onUpdate();
  };
  const onCustom = (e: Event) => {
    const detail = (e as CustomEvent<{ newCarId?: string }>).detail;
    onUpdate(detail?.newCarId);
  };

  window.addEventListener("storage", onStorage);
  window.addEventListener(GALLERY_UPDATE_EVENT, onCustom);

  let channel: BroadcastChannel | null = null;
  if (typeof BroadcastChannel !== "undefined") {
    try {
      channel = new BroadcastChannel(CHANNEL_NAME);
      channel.onmessage = (ev) => {
        onUpdate(ev.data?.newCarId);
      };
    } catch {
      channel = null;
    }
  }

  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(GALLERY_UPDATE_EVENT, onCustom);
    channel?.close();
  };
}

export function loadLocalCars(): GalleryCar[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as GalleryCar[]) : [];
  } catch {
    return [];
  }
}

function saveLocal(cars: GalleryCar[]) {
  const trimmed = cars.slice(-36);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(trimmed));
  } catch {
    // If quota is tight, keep the most recent cars
    let count = Math.min(trimmed.length, 16);
    while (count >= 1) {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(trimmed.slice(-count)));
        return;
      } catch {
        count = Math.floor(count / 2);
      }
    }
    throw new Error("Browser storage is full — remove older cars in the Showcase Garage.");
  }
}

async function loadSeedManifest(): Promise<GalleryCar[]> {
  try {
    const res = await fetch(assetUrl("/gallery/manifest.json"));
    if (!res.ok) return [];
    const data = (await res.json()) as { cars: GalleryCar[] };
    return (data.cars ?? []).map((c) => ({
      ...c,
      demo: true,
      imageUrl: assetUrl(
        c.imageUrl.startsWith("/") ? c.imageUrl : `/${c.imageUrl}`
      ),
    }));
  } catch {
    return [];
  }
}

export async function listGalleryCars(options?: {
  includeDemo?: boolean;
}): Promise<GalleryCar[]> {
  const includeDemo = options?.includeDemo ?? true;
  const seeds = includeDemo ? await loadSeedManifest() : [];
  const local = loadLocalCars();
  const byId = new Map<string, GalleryCar>();
  for (const c of seeds) byId.set(c.id, c);
  for (const c of local) byId.set(c.id, c);
  return [...byId.values()].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result));
    r.onerror = () => reject(new Error("Could not read image"));
    r.readAsDataURL(blob);
  });
}

export async function addGalleryCar(
  blob: Blob,
  displayName?: string
): Promise<GalleryCar> {
  const id =
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID()
      : `car-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

  const car: GalleryCar = {
    id,
    imageUrl: await blobToDataUrl(blob),
    displayName: displayName?.trim().slice(0, 32) || undefined,
    createdAt: new Date().toISOString(),
    demo: false,
  };
  const local = loadLocalCars();
  local.push(car);
  saveLocal(local);
  broadcastUpdate(car.id);
  return car;
}

export function removeGalleryCar(id: string): void {
  const local = loadLocalCars().filter((c) => c.id !== id);
  saveLocal(local);
  broadcastUpdate();
}

export function clearLocalGalleryCars(): void {
  if (typeof window === "undefined") return;
  localStorage.removeItem(STORAGE_KEY);
  broadcastUpdate();
}
