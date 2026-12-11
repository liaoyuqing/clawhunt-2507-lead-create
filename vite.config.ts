import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  base: "./",
  plugins: [react()],
  build: {
    outDir: "dist",
    assetsInlineLimit: 1024 * 1024,
    chunkSizeWarningLimit: 2048,
  },
  server: { port: 5180 },
  preview: { port: 4180 },
});
