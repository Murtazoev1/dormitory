import type { MetadataRoute } from "next";
export default function manifest(): MetadataRoute.Manifest {
  return { name: "Дафтари хобгоҳ", short_name: "Дафтар", start_url: "/", display: "standalone", background_color: "#F6F7F4", theme_color: "#0E6B6F",
    icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml" }] };
}
