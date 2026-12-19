import JenvuMark from "@/components/JenvuMark";

/** Decorative motion is isolated from sign-in, verification and session handoff. */
export function AuthScene() {
  return (
    <aside className="auth-scene" aria-label="Jenvu rocket launch">
      <svg className="auth-launch-art" viewBox="0 0 600 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <defs>
          <radialGradient id="launch-glow"><stop stopColor="var(--dot-blue)" stopOpacity=".3" /><stop offset="1" stopColor="var(--dot-blue)" stopOpacity="0" /></radialGradient>
          <linearGradient id="launch-body" x1="0" x2="1"><stop stopColor="var(--dot-neutral)" /><stop offset=".45" stopColor="var(--feature-foreground)" /><stop offset="1" stopColor="var(--dot-neutral)" /></linearGradient>
          <linearGradient id="launch-exhaust" x2="0" y2="1"><stop stopColor="var(--feature-foreground)" /><stop offset=".25" stopColor="var(--dot-blue)" /><stop offset="1" stopColor="var(--dot-blue)" stopOpacity="0" /></linearGradient>
        </defs>
        <ellipse cx="300" cy="680" rx="350" ry="420" fill="url(#launch-glow)" />
        <g className="auth-launch-stars" fill="var(--feature-foreground)">
          {Array.from({ length: 64 }, (_, i) => <circle key={i} cx={(i * 137 + 29) % 600} cy={(i * 83 + 41) % 900} r={i % 7 === 0 ? 1.5 : .7} opacity={.15 + (i % 5) * .1} />)}
        </g>
        <g className="auth-launch-plume" fill="none" stroke="url(#launch-exhaust)" strokeLinecap="round">
          {Array.from({ length: 25 }, (_, i) => {
            const offset = (i - 12) * 17;
            return <path key={i} d={`M ${300 + offset * .045} 535 C ${300 + offset * .16} 655, ${300 + offset * 1.3} 705, ${300 + offset * 1.7} 930`} strokeWidth={i % 3 === 0 ? 2 : 1.2} strokeDasharray="1 9" style={{ animationDelay: `${-i * .17}s` }} />;
          })}
        </g>
        <g className="auth-launch-rocket">
          <path d="M 274 489 L 248 535 L 276 522 M 326 489 L 352 535 L 324 522" fill="url(#launch-body)" />
          <path d="M 300 382 C 278 410 272 438 275 506 L 283 530 L 317 530 L 325 506 C 328 438 322 410 300 382 Z" fill="url(#launch-body)" />
          <path d="M 300 382 C 288 397 280 417 277 433 L 323 433 C 320 417 312 397 300 382" fill="var(--feature-foreground)" />
          <circle cx="300" cy="459" r="12" fill="var(--feature)" stroke="var(--dot-neutral)" strokeWidth="3" />
          <path d="M 284 530 L 290 540 L 310 540 L 316 530" fill="var(--dot-neutral)" />
        </g>
        <g stroke="var(--dot-neutral)" strokeOpacity=".15" fill="none"><ellipse cx="300" cy="830" rx="250" ry="45" /><ellipse cx="300" cy="830" rx="220" ry="30" /></g>
      </svg>
      <div className="auth-scene-caption"><span className="auth-scene-eyebrow">YOUR NEXT FRONTIER</span><p className="auth-scene-tagline">Don't Look<br />Just trade</p></div>
      <div className="auth-scene-brand"><JenvuMark className="h-7 w-7" /><span>Jenvu</span><span className="auth-scene-status">Market intelligence, elevated.</span></div>
    </aside>
  );
}
