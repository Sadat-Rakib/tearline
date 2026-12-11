import { Check, Copy } from "lucide-react";
import { useState } from "react";
import clsx from "clsx";

export function CopyButton({ text, label = "Copy", className }: { text: string; label?: string; className?: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setDone(true);
          setTimeout(() => setDone(false), 1400);
        } catch {
          /* Clipboard blocked: nothing to do. */
        }
      }}
      className={clsx(
        "inline-flex items-center gap-1.5 border border-ink-600 bg-ink-800 px-2 py-1 text-xs text-ink-200 transition hover:border-ink-500 hover:text-ink-100",
        className,
      )}
      aria-label={label}
    >
      {done ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
      {done ? "Copied" : label}
    </button>
  );
}
