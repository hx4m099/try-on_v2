import type { MetadataRoute } from "next"

export default function manifest(): MetadataRoute.Manifest {
  return { name: "TryOn", short_name: "TryOn", lang: "es", start_url: "/", display: "standalone",
    background_color: "#10131a", theme_color: "#10131a", icons: [{ src: "/logo.png", type: "image/png", sizes: "any" }] }
}
