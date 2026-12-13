import authPanel from "@/assets/auth-panel.jpg.asset.json";

/** Media is isolated from sign-in so changing the scene never changes auth. */
export function AuthScene() {
  return (
    <aside className="auth-scene" aria-label="Jenvu visual">
      <img src={authPanel.url} alt="" width={1200} height={1600} fetchPriority="high" className="auth-scene-media" />
      <div className="auth-scene-shade" />
      <p className="auth-scene-tagline">Look first.<br />Then trade.</p>
    </aside>
  );
}