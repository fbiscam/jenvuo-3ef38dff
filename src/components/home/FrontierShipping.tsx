import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowUpRight, Pause, Play } from "lucide-react";
import { FrontierParticleWave } from "./FrontierParticleWave";

/** Product illustrations, not invented releases or live market outcomes. */
export function FrontierShipping() {
  const [playing, setPlaying] = useState(false);
  useEffect(() => { setPlaying(!window.matchMedia("(prefers-reduced-motion: reduce)").matches); }, []);
  return (
    <section className="frontier-shipping mx-auto max-w-7xl px-5 py-16 sm:py-24" aria-labelledby="frontier-shipping-title">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2 id="frontier-shipping-title" className="text-[32px] font-medium tracking-tight sm:text-[42px]">Shipping the frontier</h2>
        <Link to="/insights" className="inline-flex items-center gap-2 text-sm font-medium">Explore Insights <ArrowUpRight size={16} /></Link>
      </div>
      <div className="mt-8 grid gap-5 lg:grid-cols-2">
        <article className="frontier-feature relative isolate min-h-[410px] overflow-hidden rounded-[22px]">
          <FrontierParticleWave compact />
          <div className="relative z-10 px-7 pt-7 sm:px-9 sm:pt-9">
            <p className="text-xs font-medium uppercase tracking-[0.14em] opacity-65">Intelligence, connected</p>
            <h3 className="mt-3 max-w-sm text-[34px] font-medium leading-tight tracking-tight sm:text-[44px]">Meet Jenvu AI</h3>
            <p className="mt-4 max-w-[310px] text-[16px] leading-relaxed opacity-70">Leading models for reasoning, code and creative work. All in one workspace.</p>
          </div>
          <Link to="/models" className="absolute bottom-7 left-7 z-10 inline-flex items-center gap-2 text-sm font-medium sm:left-9">Explore models <ArrowUpRight size={17} /></Link>
        </article>
        <div className="frontier-mini-grid grid gap-5 sm:grid-cols-2 lg:grid-cols-1" data-playing={playing}>
          <article className="frontier-mini relative min-h-[195px] overflow-hidden rounded-[22px] p-7">
            <div className="relative z-10 max-w-[62%]"><p className="text-xs text-muted-foreground">For developers</p><h3 className="mt-2 text-[25px] font-medium tracking-tight">One API. More possibilities.</h3><Link to="/docs" className="mt-5 inline-flex items-center gap-2 text-sm font-medium">Read documentation <ArrowUpRight size={16} /></Link></div>
            <div className="frontier-code-scene" aria-hidden="true"><span>{"{ "}</span><span className="frontier-code-line">model: "jenvu"</span><span className="frontier-code-line">message: "Hello"</span><span>{"}"}</span></div>
          </article>
          <article className="frontier-mini relative min-h-[195px] overflow-hidden rounded-[22px] p-7">
            <div className="relative z-10 max-w-[62%]"><p className="text-xs text-muted-foreground">Market intelligence</p><h3 className="mt-2 text-[25px] font-medium tracking-tight">A clearer view of the markets.</h3><Link to="/platform" className="mt-5 inline-flex items-center gap-2 text-sm font-medium">Explore the platform <ArrowUpRight size={16} /></Link></div>
            <div className="frontier-market-scene" aria-hidden="true">{[32,58,45,78,66,96,82].map((h,i) => <i key={i} style={{height: h, animationDelay: `${i * -0.3}s`}} />)}</div>
          </article>
        </div>
      </div>
      <button type="button" className="mt-5 inline-flex items-center gap-2 text-xs text-muted-foreground" onClick={() => setPlaying(p => !p)} aria-label={playing ? "Pause product animations" : "Play product animations"}>{playing ? <Pause size={13} /> : <Play size={13} />}{playing ? "Pause illustrations" : "Play illustrations"}</button>
    </section>
  );
}
