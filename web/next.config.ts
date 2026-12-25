import type { NextConfig } from "next";

// Styles are built by Tailwind 3 through postcss.config.mjs (same as the original design).
const nextConfig: NextConfig = {
  // The screens call API addresses that end in "/" (for example /auth/users/).
  // Answer them directly instead of first redirecting to the address without "/".
  skipTrailingSlashRedirect: true,
};

export default nextConfig;
