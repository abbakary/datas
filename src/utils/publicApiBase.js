/**
 * Marketplace API base — single source for public pages and axios (api.js).
 *
 * - Production: VITE_API_BASE or https://daliportal-api.daliportal.com
 * - Dev local backend: HTTP://127.0.0.1:8000 when running uvicorn locally
 * - Dev proxy fallback: /api when you want to proxy to production through Vite
 */
const PRODUCTION_API = "https://daliportal-api.daliportal.com";

function resolvePublicApiBase() {
  const fromEnv = import.meta.env?.VITE_API_BASE?.trim();
  if (fromEnv) return fromEnv.replace(/\/$/, "");
  if (import.meta.env.DEV) return "http://127.0.0.1:8000";
  return PRODUCTION_API;
}

export const PUBLIC_API_BASE = resolvePublicApiBase();

export default PUBLIC_API_BASE;