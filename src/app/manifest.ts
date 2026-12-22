import type { MetadataRoute } from "next";
import { site } from "@/lib/site";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: site.name, short_name: "პოეზია", description: site.description, lang: "ka", start_url: "/", display: "standalone",
    background_color: "#17181a", theme_color: "#17181a",
    icons: [{ src: "/icon.png", sizes: "512x512", type: "image/png" }],
  };
}
