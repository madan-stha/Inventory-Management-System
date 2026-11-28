import path from "node:path";

/** @type {import('next').NextConfig} */
const nextConfig = {
  // Self-contained server bundle in .next/standalone (used by the Docker image).
  output: "standalone",
  // Monorepo: trace dependencies from the repo root so the shared workspace
  // and hoisted node_modules are included in the standalone bundle.
  outputFileTracingRoot: path.join(import.meta.dirname, ".."),
};

export default nextConfig;
