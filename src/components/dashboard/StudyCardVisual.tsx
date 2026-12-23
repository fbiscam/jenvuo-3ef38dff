/** Decorative, local-only motion: card buttons retain their existing prompts. */
export default function StudyCardVisual({ index, image }: { index: number; image: string }) {
  return <div className={`study-card-visual study-visual-${index}`} aria-hidden="true">
    <img src={image} alt="" width={index === 0 ? 272 : 136} height={136} loading={index === 0 ? "eager" : "lazy"} fetchPriority={index === 0 ? "high" : "low"}/>
    <svg className="study-motion-art" viewBox="0 0 136 136" fill="none">
      {index === 0 && <g className="study-scan"><path d="M28 42H108M28 68H108M28 94H108" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/><circle cx="42" cy="42" r="5" fill="currentColor"/><circle cx="68" cy="68" r="5" fill="currentColor"/><circle cx="94" cy="94" r="5" fill="currentColor"/></g>}
      {index === 1 && <g className="study-orbit"><ellipse cx="68" cy="68" rx="47" ry="21" stroke="currentColor"/><ellipse cx="68" cy="68" rx="21" ry="47" stroke="currentColor"/><circle cx="68" cy="68" r="9" fill="currentColor"/><circle cx="115" cy="68" r="4" fill="currentColor"/></g>}
      {index === 2 && <g className="study-check"><rect x="32" y="30" width="72" height="76" rx="16" stroke="currentColor" strokeWidth="2"/><path d="M48 51L54 57L64 45M73 52H90M48 78L54 84L64 72M73 79H90" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"/></g>}
      {index === 3 && <g className="study-flip"><rect x="26" y="30" width="66" height="76" rx="12" stroke="currentColor" strokeWidth="2" transform="rotate(-10 59 68)"/><rect x="44" y="28" width="66" height="76" rx="12" fill="currentColor" fillOpacity=".14" stroke="currentColor" strokeWidth="2"/><path d="M60 54H94M60 66H85M60 78H90" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/></g>}
      {index === 4 && <g className="study-wave">{[32,44,56,68,80,92,104].map((x,i)=><path key={x} className={`study-wave-bar study-wave-bar-${i}`} d={`M${x} 48V88`} stroke="currentColor" strokeWidth="5" strokeLinecap="round"/>)}</g>}
    </svg>
  </div>;
}