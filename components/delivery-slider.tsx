// The moving free delivery line. Two identical halves slide by exactly one half, so the loop has no visible jump.
// Left-to-right languages move to the left, right-to-left languages move to the right (see .slide in globals.css).
export function DeliverySlider({ lines, colors }: { lines: string[]; colors: { background: string; color: string } }) {
  if (!lines.length) return null;
  const chars = lines.join("").length, times = Math.max(2, Math.ceil(420 / chars)); // enough copies to fill a wide screen
  const half = Array.from({ length: times }, () => lines).flat();
  return <div data-slider style={colors} className="overflow-hidden"><p className="sr-only">{lines.join(". ")}</p>
    <div aria-hidden className="slide flex w-max" style={{ animationDuration: `${Math.round(chars * times * 0.085)}s` }}>
      {[0, 1].map((h) => <div key={h} className={`flex shrink-0 min-w-[100vw] justify-around ${h ? "slide-copy" : ""}`}>{half.map((l, i) => <span key={i} className={`${i >= lines.length ? "slide-copy " : ""}px-gutter-xl py-2.5 whitespace-nowrap font-label text-label-lg`}>{l}</span>)}</div>)}
    </div></div>;
}
