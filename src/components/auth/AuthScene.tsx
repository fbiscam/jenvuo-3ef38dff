import JenvuMark from "@/components/JenvuMark";
import rocket from "@/assets/jenvu-login-rocket.png.asset.json";

/** Media is isolated from sign-in so changing the scene never changes auth. */
export function AuthScene() {
  return (
    <aside className="auth-scene" aria-label="Jenvu visual">
      <picture>
        <source media="(max-width: 767px)" srcSet="data:image/gif;base64,R0lGODlhAQABAAD/ACwAAAAAAQABAAACADs=" />
        <img src={rocket.url} width={566} height={493} fetchPriority="high" className="auth-scene-media" alt="Rocket launching into a pale sky above snowy mountains" />
      </picture>
      <p className="auth-scene-tagline">Don't Look<br />Just trade</p>
      <div className="auth-scene-brand"><JenvuMark className="h-7 w-7" /><span>Jenvu</span></div>
    </aside>
  );
}