import { useEffect, useState } from "react";
import { api, type Health } from "./api";

export function useHealth(intervalMs = 15000) {
  const [health, setHealth] = useState<Health | null>(null);
  const [down, setDown] = useState(false);
  useEffect(() => {
    let alive = true;
    const load = () =>
      api
        .health()
        .then((value) => alive && (setHealth(value), setDown(false)))
        .catch(() => alive && setDown(true));
    load();
    const timer = setInterval(load, intervalMs);
    return () => {
      alive = false;
      clearInterval(timer);
    };
  }, [intervalMs]);
  return { health, down };
}
