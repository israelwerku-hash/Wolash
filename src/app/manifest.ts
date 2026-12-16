import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Selah Duo — Daily Bible Pet",
    short_name: "Selah Duo",
    description:
      "Co-parent a shared virtual pet through daily 3-minute Bible reading together.",
    start_url: "/",
    display: "standalone",
    background_color: "#FDF8F2",
    theme_color: "#4F7A5B",
    icons: [
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
      },
    ],
  };
}
