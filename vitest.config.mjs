import path from "node:path";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      "@": path.resolve("src"),
    },
  },
  test: {
    environment: "node",
    include: ["tests/**/*.test.ts"],
    passWithNoTests: true,
    // 测试共享一个 SQLite 文件，必须串行执行避免跨进程互删数据
    fileParallelism: false,
    env: {
      DATA_DIR: "./.test-data",
      MOCK_SMS: "true",
      MOCK_WECHAT: "true",
      SESSION_DAYS: "7",
    },
  },
});
