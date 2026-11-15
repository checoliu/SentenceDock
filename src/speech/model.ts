export const MODEL_ID = "onnx-community/Kokoro-82M-v1.0-ONNX";
export const MODEL_REVISION = "1939ad2a8e416c0acfeecc08a694d14ef25f2231";
export const MODEL_CACHE = "sentence-dock-kokoro-q8-v1";
export const MODEL_ROOT = "/speech/models/kokoro/";
export const MODEL_FILES = [
  { path: "config.json", size: 44 },
  { path: "tokenizer.json", size: 3497 },
  { path: "tokenizer_config.json", size: 113 },
  {
    path: "onnx/model_quantized.onnx",
    size: 92361116,
    sha256: "fbae9257e1e05ffc727e951ef9b9c98418e6d79f1c9b6b13bd59f5c9028a1478",
  },
] as const;
export async function modelCached(): Promise<boolean> {
  if (typeof caches === "undefined") return false;
  const cache = await caches.open(MODEL_CACHE);
  return (
    await Promise.all(
      MODEL_FILES.map(async (f) => {
        const r = await cache.match(MODEL_ROOT + f.path);
        return (
          !!r && r.headers.get("x-sentence-dock-verified") === String(f.size)
        );
      }),
    )
  ).every(Boolean);
}
export async function downloadModel(
  consent: boolean,
  progress: (percent: number) => void,
  signal?: AbortSignal,
) {
  if (!consent)
    throw new Error("请先阅读模型来源、大小与联网说明，再确认下载。");
  if (typeof caches === "undefined")
    throw new Error("浏览器不支持模型缓存，请使用系统语音。");
  const cache = await caches.open(MODEL_CACHE);
  const total = MODEL_FILES.reduce((n, f) => n + f.size, 0);
  let completed = 0;
  for (const file of MODEL_FILES) {
    const key = MODEL_ROOT + file.path;
    const existing = await cache.match(key);
    if (
      existing?.headers.get("x-sentence-dock-verified") === String(file.size)
    ) {
      completed += file.size;
      continue;
    }
  if(typeof navigator!=="undefined"&&navigator.onLine===false)throw Error("当前离线，联网后自动继续准备朗读文件。");
    const response = await fetch(
      `https://huggingface.co/${MODEL_ID}/resolve/${MODEL_REVISION}/${file.path}`,
      {
        credentials: "omit",
        referrerPolicy: "no-referrer",
        signal,
      },
    );
    if (!response.ok || !response.body)
      throw new Error("模型下载失败，请检查网络后重试；尚未使用 AI 语音。");
    const reader = response.body.getReader();
    const chunks: Uint8Array<ArrayBuffer>[] = [];
    let length = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      chunks.push(value);
      length += value.length;
      if (length > file.size) {
        await reader.cancel();
        throw new Error("模型大小校验失败，已拒绝加载。");
      }
      progress(Math.round(((completed + length) / total) * 100));
    }
    if (length !== file.size) throw new Error("模型下载不完整，请重试。");
    const blob = new Blob(chunks);
    const bytes = await blob.arrayBuffer();
    if ("sha256" in file) {
      const hash = Array.from(
        new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)),
        (b) => b.toString(16).padStart(2, "0"),
      ).join("");
      if (hash !== file.sha256) throw new Error("模型校验失败，已拒绝加载。");
    }
    await cache.put(
      key,
      new Response(bytes, {
        headers: { "x-sentence-dock-verified": String(file.size) },
      }),
    );
    completed += file.size;
  }
  progress(100);
}
