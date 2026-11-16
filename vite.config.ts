import { defineConfig } from "vite";
// Both copies come from the same locked ONNX package and verified asset manifest.
// Share the emitted URL without rewriting bytes, PCM, or inference settings.
const assetFileNames=(asset:{names:string[]})=>asset.names.includes("ort-wasm-simd-threaded.jsep.wasm")
  ? "speech/runtime/[name][extname]" : "assets/[name]-[hash][extname]";
export default defineConfig(({ mode }) => ({
  build: {
    outDir: mode === "labs" ? "dist-labs" : "dist",
    sourcemap: false,
    rollupOptions: { output: { assetFileNames }, input: mode === "labs" ? { main: "index.html", ocrTest: "ocr-test.html", captureTest:"capture-test.html",speechLab:"speech-lab.html",aiLab:"ai-lab.html",ttsPerf:"tts-perf.html",ocrBenchmark:"ocr-benchmark.html",crossTabTest:"cross-tab-test.html",dictionaryBenchmark:"dictionary-benchmark.html",dictionaryAudit:"dictionary-audit.html" } : { main: "index.html" } },
  },
  worker: { format: "es", rollupOptions: { output: { assetFileNames } } },
  server: { headers:{"Cross-Origin-Opener-Policy":"same-origin","Cross-Origin-Embedder-Policy":"require-corp"}, host: "127.0.0.1", port: 5173, strictPort: true },
  preview: { headers:{"Cross-Origin-Opener-Policy":"same-origin","Cross-Origin-Embedder-Policy":"require-corp"}, host: "127.0.0.1", port: 4173, strictPort: true },
}));
