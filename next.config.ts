import os from "node:os";
import type { NextConfig } from "next";

// This machine's own IPv4 addresses, so the dev server can also be opened as http://<ip>:3004.
const localAddresses = Object.values(os.networkInterfaces())
  .flat()
  .filter((i) => i?.family === "IPv4")
  .map((i) => i!.address);

const nextConfig: NextConfig = {
  // Set only for a production Docker build served under a Traefik PathPrefix
  // (/cardcatalogue on apps.lib.kth.se). Must be set to the same value both at
  // build time (bakes basePath into asset URLs, see the BASE_PATH build arg in
  // Dockerfile) and at container runtime (`next start` re-reads this config),
  // see BASE_PATH in docker-compose.yml.
  ...(process.env.BASE_PATH ? { basePath: process.env.BASE_PATH } : {}),
  // Exposed to the browser bundle so hand-built URLs (<img src>) can be prefixed.
  env: { NEXT_PUBLIC_BASE_PATH: process.env.BASE_PATH ?? "" },
  // Without this, `next dev` blocks scripts and HMR when the page is opened as 127.0.0.1 or by this
  // machine's IP address instead of localhost, so the page is shown but never hydrates and buttons do
  // nothing. Dev only. The list is read when the dev server starts.
  allowedDevOrigins: ["127.0.0.1", ...localAddresses],
  // sharp is a native module; keep it out of the bundle.
  serverExternalPackages: ["sharp"],
};

export default nextConfig;
