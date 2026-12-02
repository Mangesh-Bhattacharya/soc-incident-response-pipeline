import type { PipelineResult, SplunkAlert } from "./types";

// Defaults to a same-origin relative path so this "just works" behind the
// nginx reverse proxy in docker-compose.yml (which serves the dashboard and
// proxies /api/* to the backend on the same origin -- no CORS, no second
// port to open). Set VITE_API_BASE_URL to point at a different host, e.g.
// when running `vite dev` against a backend on a different port.
const API_BASE = (import.meta.env.VITE_API_BASE_URL as string | undefined) ?? "";

// The GitHub Pages build is a static demo with no backend to find, so it skips
// the probe instead of logging a guaranteed 404 on every page load.
const DEMO_ONLY = import.meta.env.VITE_DEMO_ONLY === "true";

export async function checkBackendHealth(timeoutMs = 1500): Promise<boolean> {
  if (DEMO_ONLY) return false;
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    const response = await fetch(`${API_BASE}/api/health`, { signal: controller.signal });
    clearTimeout(timer);
    if (!response.ok) return false;
    // Don't trust response.ok alone: `vite dev`'s SPA fallback serves
    // index.html with a 200 for any unmatched route (including /api/health
    // when no backend is running), which would otherwise read as "healthy".
    const body = await response.json();
    return body?.status === "ok";
  } catch {
    return false;
  }
}

export async function processAlertLive(alert: SplunkAlert): Promise<PipelineResult> {
  const response = await fetch(`${API_BASE}/api/process`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(alert),
  });
  if (!response.ok) {
    throw new Error(`Backend returned HTTP ${response.status}`);
  }
  return response.json();
}
