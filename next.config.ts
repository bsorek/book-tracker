import type { NextConfig } from "next";

// Builds use webpack (`next build --webpack`), not Turbopack. Turbopack runs CSS loaders in a
// helper process reached over a local port, which eh's offline sandbox blocks.
const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // PGlite loads its WebAssembly and data files from its package directory at runtime.
  serverExternalPackages: ["@electric-sql/pglite"],
};

export default nextConfig;
