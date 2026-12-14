// The backend's address. On Vercel it can be set with the VITE_API_BASE
// environment variable (e.g. https://my-backend.onrender.com/api), so a server
// move needs no code change; without it, the address below is used.
// Moved 28 Nov 2026 from saraswati-tutorial1-2 (suspended) to the new Render
// service saraswati-backend.
const FROM_VERCEL = String(import.meta.env.VITE_API_BASE || "").trim().replace(/\/+$/, "");

// The live backend (also used at build time by scripts/prerender.mjs for the blog sitemap)
export const LIVE_API_BASE = FROM_VERCEL || "https://saraswati-backend-1i4z.onrender.com/api";

// (No window while pages are prerendered at build time.)
const host = typeof window !== "undefined" ? window.location.hostname : "";

export const API_BASE =
  host === "localhost" || host === "127.0.0.1" ? "http://localhost:5001/api" : LIVE_API_BASE;
