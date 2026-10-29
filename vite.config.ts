import { defineConfig } from "vite";
export default defineConfig({
  build: {
    rollupOptions: { input: { main: "index.html", ocrTest: "ocr-test.html", captureTest:"capture-test.html",speechLab:"speech-lab.html",aiLab:"ai-lab.html",ttsPerf:"tts-perf.html",ocrBenchmark:"ocr-benchmark.html",crossTabTest:"cross-tab-test.html",dictionaryBenchmark:"dictionary-benchmark.html",dictionaryAudit:"dictionary-audit.html" } },
  },
  worker: { format: "es" },
  server: { headers:{"Cross-Origin-Opener-Policy":"same-origin","Cross-Origin-Embedder-Policy":"require-corp"}, host: "127.0.0.1", port: 5173, strictPort: true },
  preview: { headers:{"Cross-Origin-Opener-Policy":"same-origin","Cross-Origin-Embedder-Policy":"require-corp"}, host: "127.0.0.1", port: 4173, strictPort: true },
});
