import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "BANAFSHA Belajar Seru",
    short_name: "BANAFSHA",
    description: "Tempat belajar yang seru dan berwarna untuk anak.",
    start_url: "/",
    display: "standalone",
    background_color: "#bfeaff",
    theme_color: "#bfeaff",
    lang: "id",
    icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml" }],
  };
}
