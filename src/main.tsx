import { createRoot } from "react-dom/client";
import App, { preloadRoute } from "./App.tsx";
import "./index.css";
import { captureAttribution } from "./lib/attribution";

captureAttribution();

const render = () => createRoot(document.getElementById("root")!).render(<App />);

// A page opened directly (e.g. /reservar from an ad) loads its chunk first, so the
// static fallback stays on screen until the real page can replace it.
const loading = preloadRoute(location.pathname);
if (loading) loading.then(render, render);
else render();
