import fs from "node:fs";
import path from "node:path";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

const PDF_WORKER_PATH = path.resolve("node_modules/pdfjs-dist/build/pdf.worker.min.mjs");

function pdfWorkerPlugin() {
  return {
    name: "pdfjs-worker",
    configureServer(server) {
      server.middlewares.use("/pdf.worker.min.mjs", (_req, res) => {
        res.setHeader("Content-Type", "application/javascript; charset=utf-8");
        fs.createReadStream(PDF_WORKER_PATH).pipe(res);
      });
    },
    generateBundle() {
      this.emitFile({
        type: "asset",
        fileName: "pdf.worker.min.mjs",
        source: fs.readFileSync(PDF_WORKER_PATH),
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), pdfWorkerPlugin()],
  css: {
    preprocessorOptions: {
      scss: {
        api: "modern-compiler",
      },
    },
  },
});
