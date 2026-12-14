import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
export default defineConfig({
  plugins: [react()],
  test: {
    environment: "jsdom",
    include: ["week-*/tests/ui.test.jsx"],
    setupFiles: ["./client-shared/test-setup.js"],
  },
});
