import path from "node:path";
import type { NextConfig } from "next";

const zxingReader = "./node_modules/zxing-wasm/dist/es/reader/index.js";

const nextConfig: NextConfig = {
  transpilePackages: ["zxing-wasm"],
  turbopack: {
    resolveAlias: {
      "zxing-wasm/reader": zxingReader,
    },
  },
  webpack: (config) => {
    config.resolve.alias = {
      ...config.resolve.alias,
      "zxing-wasm/reader": path.join(process.cwd(), "node_modules/zxing-wasm/dist/es/reader/index.js"),
    };
    return config;
  },
};

export default nextConfig;
