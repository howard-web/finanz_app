import type { MetadataRoute } from "next";

/**
 * Web-App-Manifest: macht die App im Browser installierbar (eigenes Fenster, Symbol im Dock).
 * Start über "/" – der Proxy leitet auf die zuletzt gewählte Sprache weiter.
 * Symbole liegen in public/icons/ (Quellen: icon.svg, icon-maskable.svg).
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Finanzen",
    short_name: "Finanzen",
    description: "Persönliche Finanzen & Portfolio",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#f6f6f4",
    theme_color: "#f6f6f4",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
