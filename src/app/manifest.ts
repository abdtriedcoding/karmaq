import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "KarmaQ — Cohort Karma Q&A",
    short_name: "KarmaQ",
    description:
      "Reddit-style Q&A for private cohorts: voted, solved answers and karma for helpful members.",
    start_url: "/groups",
    scope: "/",
    display: "standalone",
    background_color: "#fbfbfd",
    theme_color: "#4b3cc9",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      {
        src: "/icons/icon-maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
