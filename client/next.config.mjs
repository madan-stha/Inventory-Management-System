import path from "node:path";

/** @type {import('next').NextConfig} */
const nextConfig = {
  // Self-contained server bundle in .next/standalone (used by the Docker image).
  output: "standalone",
  // The browser only talks to this site. Set when the client is built.
  async rewrites() {
    const apiUrl = process.env.API_URL ?? process.env.NEXT_PUBLIC_API_BASE_URL;
    return [
      {
        source: "/api/:path*",
        destination: `${apiUrl || "http://localhost:8000"}/:path*`,
      },
    ];
  },
  // Monorepo: trace dependencies from the repo root so the shared workspace
  // and hoisted node_modules are included in the standalone bundle.
  outputFileTracingRoot: path.join(import.meta.dirname, ".."),
};

export default nextConfig;
