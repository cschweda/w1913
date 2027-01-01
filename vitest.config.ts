import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    // Several tests read the whole edition (hundreds of megabytes), which takes more than the usual 5 s on a busy machine.
    testTimeout: 60_000,
    include: ["packages/*/src/**/*.test.ts", "apps/*/shared/**/*.test.ts", "apps/*/app/**/*.test.ts", "scripts/**/*.test.ts", "tools/secondary/**/*.test.ts"],
  },
});
