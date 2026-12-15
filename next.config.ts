import type { NextConfig } from "next";

// cacheComponents is left off: the app pages depend on who is logged in,
// so a prerendered static shell would buy nothing and add rules to every page.
const nextConfig: NextConfig = {
  images: {
    // The marketing pages ship images already sized (copied from the static
    // site), so serve them as-is rather than spending the image optimizer quota.
    unoptimized: true,
  },
  experimental: {
    // "Add an item" sends a photo. The form shrinks it first (about 300 KB),
    // so this only needs headroom over the 1 MB default.
    serverActions: { bodySizeLimit: "6mb" },
  },
};

export default nextConfig;
