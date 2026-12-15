import { defineConfig } from "vite";
export default defineConfig({
  base: "./",
  build: {
    assetsInlineLimit: 150000,
    chunkSizeWarningLimit: 2500,
    target: "es2021",
    modulePreload: false,
  },
});
