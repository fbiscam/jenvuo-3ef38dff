import JenvuMark from "@/components/JenvuMark";
import rocket from "@/assets/jenvu-login-rocket.png.asset.json";

/** Original launch artwork stays separate from sign-in and session handoff. */
export function AuthScene() {
  return (
    <aside className="auth-scene auth-scene-photo" aria-label="Jenvu rocket launch">
      <img className="auth-scene-media" src={rocket.url} alt="Rocket launching above the clouds" width={1024} height={1536} fetchPriority="high" />
      <div className="auth-scene-caption"><p className="auth-scene-tagline">Don't Look<br />Just trade</p></div>
      <div className="auth-scene-brand"><JenvuMark className="h-7 w-7" /><span>Jenvu</span></div>
    </aside>
  );
}
