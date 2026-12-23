import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "M5Stack", short_name: "M5Stack", start_url: "/", display: "standalone", lang: "de",
    background_color: "#2f5d7c", theme_color: "#2f5d7c",
    icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml" }],
  };
}
