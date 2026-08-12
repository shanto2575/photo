import path from "node:path";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname),
      // Next.js resolves `server-only` via the react-server export condition;
      // the Vitest runner does not, so point it at a no-op (see setup.ts).
      "server-only": path.resolve(import.meta.dirname, "tests/helpers/server-only-empty.ts"),
    },
  },
  test: {
    environment: "node",
    include: ["tests/**/*.test.ts"],
    setupFiles: ["./tests/setup.ts"],
    restoreMocks: true,
    sequence: { concurrent: false },
  },
});