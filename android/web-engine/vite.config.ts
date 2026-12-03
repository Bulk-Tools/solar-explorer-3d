import { defineConfig } from "vite";

export default defineConfig({
  base: "./",
  publicDir: "public",
  build: {
    outDir: "../app/src/main/assets/web",
    emptyOutDir: true,
    sourcemap: false,
    target: "es2022"
  }
});
