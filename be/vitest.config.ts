import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    pool: "forks",
    include: ["tests/**/*.test.ts"],
    exclude: ["tests/integration/**/*.test.ts", "node_modules/**/*"],
    clearMocks: true,
    restoreMocks: true,
    env: {
      JWT_SECRET: "test-jwt-secret-min32chars-for-unit-testing",
      NODE_ENV: "test",
    },
  },
});
