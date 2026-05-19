import "./LoadingScreen.css";

export default function LoadingScreen() {
  return (
    <div className="loading-screen">
      <div className="loading-logo">🌮</div>
      <h1 className="loading-title">Street Bites</h1>
      <p className="loading-sub">Warming up the grill…</p>
      <div className="loading-bar">
        <div className="loading-bar-fill" />
      </div>
    </div>
  );
}
