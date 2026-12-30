import path from "node:path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  // CodeArts 等低版本 glibc 环境无法加载 Turbopack 的原生绑定，统一使用 Webpack 构建
  turbopack: {
    root: path.resolve("."),
  },
};

export default nextConfig;
