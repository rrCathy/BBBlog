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
    env: {
      DATA_DIR: "./.test-data",
      MOCK_SMS: "true",
      MOCK_WECHAT: "true",
      SESSION_DAYS: "7",
    },
  },
});
