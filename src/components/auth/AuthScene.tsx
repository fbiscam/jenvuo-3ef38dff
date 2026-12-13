import { useEffect, useRef, useState } from "react";
import { Pause, Play } from "lucide-react";
import JenvuMark from "@/components/JenvuMark";
import video from "@/assets/jenvu-login-astronaut.mp4.asset.json";
import poster from "@/assets/jenvu-login-astronaut.jpg.asset.json";

/** Media is isolated from sign-in so changing the scene never changes auth. */
export function AuthScene() {
  const ref = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 768px)");
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => { setVisible(desktop.matches); setPlaying(desktop.matches && !motion.matches); };
    sync();
    desktop.addEventListener("change", sync);
    motion.addEventListener("change", sync);
    return () => { desktop.removeEventListener("change", sync); motion.removeEventListener("change", sync); };
  }, []);
  useEffect(() => {
    if (playing) void ref.current?.play().catch(() => setPlaying(false));
    else ref.current?.pause();
  }, [playing, visible]);
  return (
    <aside className="auth-scene" aria-label="Jenvu visual">
      {visible && <video ref={ref} src={video.url} poster={poster.url} muted loop playsInline preload="metadata" className="auth-scene-media" aria-label="Astronaut walking through icy mountains" onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} />}
      <div className="auth-scene-shade" />
      <p className="auth-scene-tagline">Look first.<br />Then trade.</p>
      <div className="auth-scene-brand"><JenvuMark className="h-7 w-7" /><span>Jenvu</span></div>
      <button type="button" className="auth-scene-control" aria-label={playing ? "Pause video" : "Play video"} onClick={() => setPlaying(!playing)}>
        {playing ? <Pause className="h-4 w-4" aria-hidden="true" /> : <Play className="h-4 w-4" aria-hidden="true" />}
      </button>
    </aside>
  );
}