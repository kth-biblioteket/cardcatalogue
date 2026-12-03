import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Set only for a production Docker build served under a Traefik PathPrefix
  // (/cardcatalogue on apps.lib.kth.se). Must be set to the same value both at
  // build time (bakes basePath into asset URLs, see the BASE_PATH build arg in
  // Dockerfile) and at container runtime (`next start` re-reads this config),
  // see BASE_PATH in docker-compose.yml.
  ...(process.env.BASE_PATH ? { basePath: process.env.BASE_PATH } : {}),
  // Exposed to the browser bundle so hand-built URLs (<img src>) can be prefixed.
  env: { NEXT_PUBLIC_BASE_PATH: process.env.BASE_PATH ?? "" },
  // sharp is a native module; keep it out of the bundle.
  serverExternalPackages: ["sharp"],
};

export default nextConfig;
