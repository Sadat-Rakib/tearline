import clsx from "clsx";
import { useHealth } from "../lib/useHealth";

export function StatusDot() {
  const { health, down } = useHealth();
  const state = down ? "Offline" : !health ? "Checking" : health.engine === "running" ? "Online" : "Warming up";
  return (
    <span className="flex items-center gap-1.5 text-xs text-ink-400" title={`Search engine: ${state}`}>
      <span className="relative flex h-2 w-2">
        {state === "Online" && <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60" />}
        <span
          className={clsx(
            "relative inline-flex h-2 w-2 rounded-full",
            state === "Online" ? "bg-emerald-400" : state === "Offline" ? "bg-red-500" : "bg-amber-400",
          )}
        />
      </span>
      {state}
    </span>
  );
}

