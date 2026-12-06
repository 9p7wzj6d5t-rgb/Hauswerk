import { defineConfig } from "vite";
export default defineConfig({
  base: "./",
  build: { outDir: "dist", target: "es2020", rollupOptions: { input: { main: "index.html", impressum: "impressum.html", datenschutz: "datenschutz.html", agb: "agb.html", avv: "avv.html", vertrag: "vertrag.html" } } },
});
