import { copyFile, mkdir, readFile, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";
const root = new URL("../", import.meta.url);
const out = new URL("public/ocr/", root);
const version = JSON.parse(
  await readFile(
    new URL("node_modules/tesseract.js/package.json", root),
    "utf8",
  ),
).version;
const coreVersion = JSON.parse(
  await readFile(
    new URL("node_modules/tesseract.js-core/package.json", root),
    "utf8",
  ),
).version;
if (version !== "7.0.0" || coreVersion !== "7.0.0")
  throw new Error(
    "OCR version changed: recheck licenses and regenerate manifest before updating.",
  );
await mkdir(new URL("core/", out), { recursive: true });
const files = [
  ["tesseract.js/dist/worker.min.js", "worker.min.js"],
  ["tesseract.js/dist/worker.min.js.LICENSE.txt", "worker.min.js.LICENSE.txt"],
  [
    "tesseract.js/dist/tesseract.min.js.LICENSE.txt",
    "tesseract.min.js.LICENSE.txt",
  ],
  ["tesseract.js-core/LICENSE", "core/LICENSE"],
  ...["lstm", "simd-lstm", "relaxedsimd-lstm"].flatMap((variant) =>
    [".wasm", ".wasm.js"].map((ext) => [
      `tesseract.js-core/tesseract-core-${variant}${ext}`,
      `core/tesseract-core-${variant}${ext}`,
    ]),
  ),
];
const manifest = {
  tesseract: version,
  core: coreVersion,
  license: "Apache-2.0",
  files: {},
};
for (const [source, target] of files) {
  await copyFile(new URL("node_modules/" + source, root), new URL(target, out));
  const bytes = await readFile(new URL(target, out));
  manifest.files[target] = {
    bytes: bytes.length,
    sha256: createHash("sha256").update(bytes).digest("hex"),
  };
}
const model = await readFile(new URL("eng.traineddata.gz", out));
const source = JSON.parse(
  await readFile(new URL("model-manifest.json", out), "utf8"),
);
if (createHash("sha256").update(model).digest("hex") !== source.sha256)
  throw new Error("English OCR model checksum mismatch.");
await writeFile(
  new URL("runtime-manifest.json", out),
  JSON.stringify(manifest, null, 2) + "\n",
);
console.log(
  `Local OCR assets ready: Tesseract ${version}, core ${coreVersion}, eng checksum verified (${fileURLToPath(out)})`,
);
