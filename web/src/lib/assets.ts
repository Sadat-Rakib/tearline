import { useEffect, useState } from "react";
import { painted } from "./paint";

// The landing page's pictures. Each one is your own file in web/public/art/ when it's there,
// and a painted stand-in when it isn't, so the page always has something to show.
//   art/sky.webp         the sky paper that tears (hero and night band)
//   art/hero-under.webp  what shows through the tear in the hero
//   art/pillars.webp     the feature image behind the benchmark chart
//   art/night.webp       what shows through the tear in the night band
const FILES = {
  sky: "sky.webp",
  heroUnder: "hero-under.webp",
  pillars: "pillars.webp",
  night: "night.webp",
} as const;

type Name = keyof typeof FILES;
export type Art = Record<Name, string> & { skySmall: string; hand?: string };

const FALLBACK: Record<Name, () => string> = {
  sky: () => painted("sky"),
  heroUnder: () => painted("browser"),
  pillars: () => painted("statues"),
  night: () => painted("night"),
};

function local(name: Name) {
  return new Promise<string | null>((resolve) => {
    const file = `${import.meta.env.BASE_URL}art/${FILES[name]}`;
    const test = new Image();
    test.onload = () => resolve(file);
    test.onerror = () => resolve(null);
    test.src = file;
  });
}

let all: Promise<Art> | null = null;

function load() {
  all ??= Promise.all((Object.keys(FILES) as Name[]).map(async (name) => [name, await local(name)] as const)).then((pairs) => {
    const found = Object.fromEntries(pairs) as Record<Name, string | null>;
    const art = Object.fromEntries((Object.keys(FILES) as Name[]).map((name) => [name, found[name] ?? FALLBACK[name]()])) as Record<Name, string>;
    // The small sky is the placeholder shown while the tear loads.
    return { ...art, skySmall: found.sky ?? painted("skySmall") };
  });
  return all;
}

export function useAssets() {
  const [art, setArt] = useState<Art | null>(null);
  useEffect(() => {
    let live = true;
    load().then((value) => live && setArt(value));
    return () => {
      live = false;
    };
  }, []);
  return art;
}
