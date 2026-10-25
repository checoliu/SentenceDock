import { defineConfig } from "vite";
export default defineConfig({
  build: {
    rollupOptions: { input: { main: "index.html", ocrTest: "ocr-test.html", captureTest:"capture-test.html",speechLab:"speech-lab.html",aiLab:"ai-lab.html" } },
  },
  worker: { format: "es" },
  server: { host: "127.0.0.1", port: 5173, strictPort: true },
  preview: { host: "127.0.0.1", port: 4173, strictPort: true },
});
