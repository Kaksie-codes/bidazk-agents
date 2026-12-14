import type { NextConfig } from "next";

// cacheComponents is left off: every page here depends on who is logged in,
// so a prerendered static shell would buy nothing and add rules to every page.
const nextConfig: NextConfig = {};

export default nextConfig;
