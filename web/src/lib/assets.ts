import { useEffect, useState } from "react";
import { painted } from "./paint";

// The landing page's images, hosted on images.higgs.ai (served with CORS, so WebGL can use them).
const BASE = "https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2F";
const image = (file: string, width: number, quality: number) => `${BASE}${file}&w=${width}&q=${quality}`;

export const ASSETS = {
  sky: image("hf_20261130_093712_934889a1-5507-486a-85e0-31c87bb725b2.png", 2400, 88),
  skySmall: image("hf_20261130_093712_934889a1-5507-486a-85e0-31c87bb725b2.png", 640, 70),
  painting: image("hf_20261130_093759_e422d95f-ccf0-42a4-ad64-da55c989689a.png", 2400, 88),
  hand: image("hf_20261130_094238_0cb8b41c-6868-49d6-b48c-0012d95b2932.png", 900, 90),
  statues: image("hf_20261130_094339_21b17037-cb1b-43e1-9e92-030a5e55fb67.png", 1400, 88),
  night: image("hf_20261130_094037_b5fcf34f-3245-4e3e-9e1d-9d2a2d441bf9.png", 2400, 88),
  avatars: image("hf_20261130_094139_ba6408ec-3977-49ad-bba9-e0e20f5f557a.png", 200, 85),
};

type Key = keyof typeof ASSETS;

// A preview build (VITE_PREVIEW=1) runs where remote images can't load, so it paints them from the start.
const PREVIEW = import.meta.env.VITE_PREVIEW === "1";

let probe: Promise<boolean> | null = null;

// One probe for the whole page: if the image host answers (with CORS), every photo is used;
// if not, every photo is painted, so the page never mixes the two.
function remoteWorks() {
  probe ??= new Promise((resolve) => {
    const test = new Image();
    test.crossOrigin = "anonymous";
    const timer = window.setTimeout(() => resolve(false), 6000);
    test.onload = () => (window.clearTimeout(timer), resolve(true));
    test.onerror = () => (window.clearTimeout(timer), resolve(false));
    test.src = ASSETS.avatars;
  });
  return probe;
}

// The hero's under-layer: your own picture at web/public/art/hero-under.webp when it's there,
// otherwise a painted browser window.
let under: Promise<string> | null = null;
export function heroUnder() {
  under ??= new Promise((resolve) => {
    const file = `${import.meta.env.BASE_URL}art/hero-under.webp`;
    const test = new Image();
    test.onload = () => resolve(file);
    test.onerror = () => resolve(painted("browser"));
    test.src = file;
  });
  return under;
}

export function useHeroUnder() {
  const [src, setSrc] = useState<string | null>(null);
  useEffect(() => {
    let live = true;
    heroUnder().then((value) => live && setSrc(value));
    return () => {
      live = false;
    };
  }, []);
  return src;
}

// The address to use for each image: the photo, or a painted stand-in (and no hand) when photos can't load.
export function useAssets() {
  const [remote, setRemote] = useState<boolean | null>(PREVIEW ? false : null);
  useEffect(() => {
    if (PREVIEW) return;
    let live = true;
    remoteWorks().then((ok) => live && setRemote(ok));
    return () => {
      live = false;
    };
  }, []);
  if (remote === null) return null;
  if (remote) return { ...ASSETS };
  const keys: Exclude<Key, "hand">[] = ["sky", "skySmall", "painting", "statues", "night", "avatars"];
  const out = Object.fromEntries(keys.map((key) => [key, painted(key)])) as Record<Exclude<Key, "hand">, string>;
  return { ...out, hand: undefined as string | undefined };
}
