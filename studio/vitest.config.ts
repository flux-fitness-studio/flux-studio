// The Studio's own tests. Separate from the website's.
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: { environment: "node" },
});
