import { useEffect, useRef, useState } from "react";
import { Pause, Play } from "lucide-react";

/** Decorative perspective ribbon. All browser work stays inside the effect. */
export function FrontierParticleWave({ compact = false }: { compact?: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [playing, setPlaying] = useState(false);
  useEffect(() => { setPlaying(!window.matchMedia("(prefers-reduced-motion: reduce)").matches); }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    const host = canvas?.parentElement;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !host || !ctx) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let width = 0;
    let height = 0;
    let frame = 0;
    let phase = 0;
    let previous = 0;
    let visible = true;
    let colors: string[] = [];

    const readColors = () => {
      const styles = getComputedStyle(host);
      colors = [styles.getPropertyValue("--frontier-wave-blue").trim(), styles.getPropertyValue("--frontier-wave-red").trim()];
    };
    const draw = () => {
      ctx.clearRect(0, 0, width, height);
      const columns = width < 600 ? 100 : 220;
      const rows = width < 600 ? 28 : 46;
      for (let row = 0; row < rows; row++) {
        const depth = row / rows;
        ctx.fillStyle = colors[row % 5 === 0 || (row > rows * 0.42 && row % 2 === 0) ? 1 : 0] ?? "currentColor";
        for (let column = 0; column < columns; column++) {
          // Phase grows leftwards: points enter on the right and leave on the left.
          const u = ((column / columns + depth * 0.047 - phase) % 1 + 1) % 1;
          const x = width * (1.15 - 1.4 * u);
          const spread = Math.pow(u, 1.55);
          const y = height * (0.24 + 0.29 * u + spread * depth * 0.65)
            + Math.sin(u * 5.2 + depth * 2.5 + phase * 3) * height * 0.035 * spread;
          const size = 0.45 + spread * 0.95;
          ctx.globalAlpha = (0.22 + spread * 0.58) * Math.min(1, u * 14) * (1 - depth * 0.3);
          ctx.fillRect(x, y, size * 1.65, size);
        }
      }
      ctx.globalAlpha = 1;
      canvas.dataset["frame"] = String(Number(canvas.dataset["frame"] ?? 0) + 1);
    };
    const tick = (now: number) => {
      if (previous === 0) previous = now;
      const elapsed = now - previous;
      if (elapsed >= 32) {
        phase -= Math.min(elapsed, 64) * 0.000012;
        previous = now;
        draw();
      }
      frame = requestAnimationFrame(tick);
    };
    const sync = () => {
      cancelAnimationFrame(frame);
      previous = 0;
      if (playing && !reduced.matches && visible && !document.hidden) frame = requestAnimationFrame(tick);
    };
    const resize = () => {
      const rect = host.getBoundingClientRect();
      width = rect.width;
      height = rect.height;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      readColors();
      draw();
    };
    const onReduced = () => { if (reduced.matches) setPlaying(false); sync(); };
    const resizeObserver = new ResizeObserver(resize);
    const themeObserver = new MutationObserver(() => { readColors(); draw(); });
    const visibilityObserver = new IntersectionObserver(([entry]) => { visible = entry?.isIntersecting ?? false; sync(); });
    resizeObserver.observe(host);
    themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    visibilityObserver.observe(host);
    document.addEventListener("visibilitychange", sync);
    reduced.addEventListener("change", onReduced);
    resize();
    onReduced();
    return () => {
      cancelAnimationFrame(frame);
      resizeObserver.disconnect();
      themeObserver.disconnect();
      visibilityObserver.disconnect();
      document.removeEventListener("visibilitychange", sync);
      reduced.removeEventListener("change", onReduced);
    };
  }, [playing]);

  return (
    <>
      <canvas ref={canvasRef} data-testid={compact ? "frontier-card-wave" : "frontier-wave"} aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full" />
      <button type="button" className="frontier-motion-control" onClick={() => setPlaying((value) => !value)} aria-label={playing ? (compact ? "Pause card ribbon" : "Pause background animation") : (compact ? "Play card ribbon" : "Play background animation")}>
        {playing ? <Pause size={14} /> : <Play size={14} />}
      </button>
    </>
  );
}