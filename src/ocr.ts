import type {TextLine} from "./crop-geometry";
import type { OcrEngine } from "./capture";
export async function createLocalOcr(signal: AbortSignal): Promise<OcrEngine> {
  if (signal.aborted) throw new DOMException("已停止", "AbortError");
  const host = new Worker(new URL("./ocr-host.ts", import.meta.url), {
    type: "module",
  });
  let sequence = 0,
    closed = false;
  const jobs = new Map<
    number,
    {
      resolve: (data: any) => void;
      reject: (e: Error) => void;
      timer: ReturnType<typeof setTimeout>;
    }
  >();
  function dispose() {
    if (closed) return;
    closed = true;
    host.terminate();
    signal.removeEventListener("abort", dispose);
    for (const job of jobs.values()) {
      clearTimeout(job.timer);
      job.reject(new Error("OCR 已停止。"));
    }
    jobs.clear();
  }
  signal.addEventListener("abort", dispose, { once: true });
  function request(
    action: string,
    image?: ArrayBuffer,
  ): Promise<{ text: string; confidence: number;lines?:TextLine[] }> {
    if (closed) return Promise.reject(new Error("OCR 已停止。"));
    const id = ++sequence;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(
        () => {
          dispose();
        },
        action === "init" ? 45_000 : 20_000,
      );
      jobs.set(id, { resolve, reject, timer });
      host.postMessage({ id, action, image }, image ? [image] : []);
    });
  }
  host.onmessage = ({ data }) => {
    const job = jobs.get(data.id);
    if (!job) return;
    clearTimeout(job.timer);
    jobs.delete(data.id);
    if (data.error) job.reject(new Error(data.error));
    else job.resolve(data);
  };
  host.onerror = () => dispose();
  try {
    await request("init");
  } catch {
    dispose();
    throw new Error(
      "本地 OCR 初始化失败或已停止。请检查 Worker、WASM 和英文模型是否完整。首次初始化最长等待 45 秒。",
    );
  }
  return {
    async recognize(canvas,locate=false) {
      const blob = await new Promise<Blob>((resolve, reject) =>
        canvas.toBlob(
          (b) => (b ? resolve(b) : reject(new Error("无法读取画面。"))),
          "image/png",
        ),
      );
      const buffer = await blob.arrayBuffer();
      return request(locate?"locate":"recognize", buffer);
    },
    async terminate() {
      dispose();
    },
  };
}
