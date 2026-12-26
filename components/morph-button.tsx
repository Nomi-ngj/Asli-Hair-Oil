"use client";
import { useRef, useState, type ReactNode } from "react";
// A button that shrinks into a round spinner while its action runs, then grows back to its own shape.
// done: what to show for a moment afterwards (only for full-width buttons, so the width does not jump).
export function MorphButton({ onPress, className = "", children, done, disabled, label, center }: { onPress: (button: HTMLButtonElement) => unknown; className?: string; children: ReactNode; done?: ReactNode; disabled?: boolean; label?: string; center?: boolean }) {
  const ref = useRef<HTMLButtonElement>(null); const [state, setState] = useState<"idle" | "busy" | "done">("idle"); const [w, setW] = useState<number>();
  const press = async () => {
    const b = ref.current; if (!b || state === "busy") return;
    const full = b.offsetWidth, h = b.offsetHeight, still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    setW(full); setState("busy"); requestAnimationFrame(() => requestAnimationFrame(() => setW(h)));
    try { await Promise.all([onPress(b), new Promise((r) => setTimeout(r, still ? 0 : 700))]); } finally {
      setW(full); setState("done");
      setTimeout(() => setW(undefined), still ? 0 : 400); // back to its normal size once the transition is over
      setTimeout(() => setState("idle"), done ? 2000 : 400);
    }
  };
  const busy = state === "busy";
  return <button ref={ref} type="button" disabled={disabled} aria-busy={busy} aria-label={busy ? label : undefined} onClick={press}
    style={{ width: w, minWidth: busy ? 0 : undefined, paddingInline: busy ? 0 : undefined, transition: "width .4s cubic-bezier(.4,0,.2,1), padding .4s cubic-bezier(.4,0,.2,1), background-color .2s, color .2s" }}
    className={`${className} overflow-hidden whitespace-nowrap ${center ? "mx-auto" : ""}`}>
    {busy ? <span aria-hidden className="block w-5 h-5 shrink-0 rounded-full border-2 border-current border-t-transparent animate-spin" /> : state === "done" && done ? done : children}
  </button>;
}
