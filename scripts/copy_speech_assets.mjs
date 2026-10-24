import { mkdir, copyFile } from "node:fs/promises";
const voices = [
  "af_heart",
  "af_bella",
  "bf_emma",
  "bf_lily",
  "bf_alice",
  "bm_fable",
  "am_michael",
];
for (const dir of ["public/speech/voices"])
  await mkdir(dir, { recursive: true });
for (const voice of voices)
  await copyFile(
    `node_modules/kokoro-js/voices/${voice}.bin`,
    `public/speech/voices/${voice}.bin`,
  );
for (const [pkg, name] of [
  ["kokoro-js", "kokoro-LICENSE"],
  ["phonemizer", "phonemizer-LICENSE"],
  ["@huggingface/transformers", "transformers-LICENSE"],
])
  await copyFile(`node_modules/${pkg}/LICENSE`, `public/speech/${name}`);
console.log(
  "Kokoro voices and licenses ready; Vite bundles the locked ONNX WASM.",
);
