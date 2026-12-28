// One moving line. Two identical halves slide by exactly one half, so the loop has no visible jump.
// Left-to-right languages move to the left, right-to-left languages move to the right (see .slide in globals.css).
export function DeliverySlider({ text, colors }: { text: string; colors: { background: string; color: string } }) {
  const times = Math.max(2, Math.ceil(420 / text.length)); // enough copies to fill a wide screen
  return <div data-slider style={colors} className="overflow-hidden"><p className="sr-only">{text}</p>
    <div aria-hidden className="slide flex w-max" style={{ animationDuration: `${Math.round(text.length * times * 0.085)}s` }}>
      {[0, 1].map((h) => <div key={h} className={`flex shrink-0 min-w-[100vw] justify-around ${h ? "slide-copy" : ""}`}>{Array.from({ length: times }, (_, i) => <span key={i} className={`${i ? "slide-copy " : ""}px-gutter-xl py-2.5 whitespace-nowrap font-label text-label-lg`}>{text}</span>)}</div>)}
    </div></div>;
}
