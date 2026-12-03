import { defineConfig } from "vite";

export default defineConfig({
  base: "./",
  publicDir: false,
  build: {
    outDir: "../app/src/main/assets/web",
    emptyOutDir: true,
    sourcemap: false,
    target: "es2022"
  }
});
