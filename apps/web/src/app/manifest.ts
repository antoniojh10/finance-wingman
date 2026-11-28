import type { MetadataRoute } from "next";

/** Web app manifest (served at /manifest.webmanifest); not localized. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Finance Wingman",
    short_name: "Wingman",
    description: "Shared personal finances: accounts, expenses, income and transfers.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#f4f5fb",
    theme_color: "#f4f5fb",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
