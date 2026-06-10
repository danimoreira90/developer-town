import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

// Mirror the "@/*" path alias from tsconfig.json so tests resolve imports
// the same way the Next app does.
const rootDir = fileURLToPath(new URL(".", import.meta.url)).replace(/[/\\]$/, "");

export default defineConfig({
  test: { environment: "node" },
  resolve: {
    alias: { "@": rootDir },
  },
});
