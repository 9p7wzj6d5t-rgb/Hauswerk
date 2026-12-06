import { defineConfig, loadEnv } from "vite";
import fs from "node:fs";
import path from "node:path";

// Produktname an einer Stelle: VITE_APP_NAME=NeuerName npm run build ersetzt "Hauswerk" überall in der fertigen App
// (Code, Seiten, Manifest, Service Worker). Interne Schlüssel (hw.*) bleiben gleich, damit gespeicherte Daten passen.
const rename = (name) => { let out = "dist"; return {
  name: "app-name",
  apply: "build",
  configResolved: (c) => { out = path.resolve(c.root, c.build.outDir); },
  renderChunk: (code) => (name === "Hauswerk" ? null : code.replaceAll("Hauswerk", name)),
  transformIndexHtml: (html) => (name === "Hauswerk" ? html : html.replaceAll("Hauswerk", name)),
  closeBundle() {
    if (name === "Hauswerk") return;
    for (const f of ["manifest.webmanifest", "sw.js"]) {
      const p = path.join(out, f);
      if (fs.existsSync(p)) fs.writeFileSync(p, fs.readFileSync(p, "utf8").replaceAll("Hauswerk", name));
    }
  },
}; };

export default defineConfig(({ mode }) => {
  const name = (loadEnv(mode, process.cwd(), "VITE_").VITE_APP_NAME || "Hauswerk").replace(/[<>"'`$\\]/g, "").trim() || "Hauswerk";
  return {
    base: "./",
    plugins: [rename(name)],
    build: { outDir: "dist", target: "es2020", rollupOptions: { input: { main: "index.html", impressum: "impressum.html", datenschutz: "datenschutz.html", agb: "agb.html", avv: "avv.html", vertrag: "vertrag.html" } } },
  };
});
