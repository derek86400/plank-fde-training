import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { defineConfig } from "vitest/config";

const root = path.dirname(fileURLToPath(import.meta.url));

function parseEnvFile(file: string): Record<string, string> {
  if (!existsSync(file)) return {};
  const lines = readFileSync(file, "utf8").split("\n");
  const pairs = lines
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith("#") && line.includes("="));
  return Object.fromEntries(
    pairs.map((line) => [
      line.slice(0, line.indexOf("=")),
      line.slice(line.indexOf("=") + 1),
    ]),
  );
}

export default defineConfig({
  resolve: {
    alias: {
      "@": path.resolve(root, "src"),
    },
  },
  test: {
    include: ["src/**/*.live.test.ts"],
    testTimeout: 180_000,
    env: parseEnvFile(path.resolve(root, ".env.local")),
  },
});
