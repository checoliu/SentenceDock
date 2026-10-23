import { createLocalOcr } from "./ocr";
import {
  CaptureSession,
  DEFAULT_CROP,
  cleanSubtitle,
  cropPixels,
} from "./capture";
import { browserCapture } from "./capture-browser";
import "./ocr-test.css";
const canvas = document.querySelector<HTMLCanvasElement>("#scene")!;
const ctx = canvas.getContext("2d")!;
const result = document.querySelector<HTMLParagraphElement>("#result")!;
const expected = document.querySelector<HTMLParagraphElement>("#expected")!;
const sentences = [
  "She went to the hospital.",
  "Children are running beside the river.",
  "Small discoveries make learning enjoyable.",
];
let index = 0,
  paused = false,
  black = false,
  abort: AbortController | null = null,
  session: CaptureSession | null = null;
function draw() {
  ctx.fillStyle = "#142c27";
  ctx.fillRect(0, 0, 1280, 720);
  if (!black) {
    ctx.fillStyle = "#274a3e";
    ctx.beginPath();
    ctx.arc(980, 210, 100, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#d5e7a3";
    ctx.font = "26px sans-serif";
    ctx.fillText("SentenceDock · Original learning scene", 60, 80);
    ctx.fillStyle = "#0b1210";
    ctx.fillRect(0, 515, 1280, 175);
    ctx.textAlign = "center";
    ctx.font = "bold 44px Arial";
    ctx.fillStyle = "#fff";
    ctx.fillText(sentences[index], 640, 610);
    ctx.textAlign = "left";
  } else {
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, 1280, 720);
  }
  expected.textContent =
    "当前预期字幕：" + (black ? "空白（应过滤）" : sentences[index]);
}
draw();
const timer = setInterval(() => {
  if (!paused) {
    index = (index + 1) % sentences.length;
    draw();
  }
}, 6000);
const pauseButton = document.querySelector<HTMLButtonElement>("#pause")!;
pauseButton.onclick = () => {
  paused = !paused;
  pauseButton.textContent = paused ? "恢复字幕轮换" : "暂停字幕轮换";
};
document.querySelector<HTMLButtonElement>("#next")!.onclick = () => {
  index = (index + 1) % sentences.length;
  draw();
};
document.querySelector<HTMLButtonElement>("#blank")!.onclick = () => {
  black = !black;
  draw();
};
function stop() {
  abort?.abort();
  abort = null;
  void session?.stop();
  session = null;
}
document.querySelector<HTMLButtonElement>("#stop")!.onclick = () => {
  stop();
  result.textContent = "已停止自检并释放资源。";
};
document.querySelector<HTMLButtonElement>("#selfcheck")!.onclick = async () => {
  stop();
  const controller = new AbortController();
  abort = controller;
  paused = true;
  draw();
  result.textContent = "正在加载本地英文 OCR…";
  const crop = document.createElement("canvas");
  const r = cropPixels(DEFAULT_CROP, 1280, 720);
  crop.width = r.width;
  crop.height = r.height;
  crop
    .getContext("2d")!
    .drawImage(canvas, r.x, r.y, r.width, r.height, 0, 0, r.width, r.height);
  try {
    const worker = await createLocalOcr(controller.signal);
    const data = await worker.recognize(crop);
    await worker.terminate();
    if (!controller.signal.aborted)
      result.textContent =
        "OCR 自检结果：" +
        (cleanSubtitle(data.text, data.confidence) ?? "未检出可靠字幕") +
        " · 置信度 " +
        Math.round(data.confidence);
  } catch (e) {
    if (!controller.signal.aborted)
      result.textContent = e instanceof Error ? e.message : "OCR 自检失败";
  } finally {
    crop.width = 0;
    crop.height = 0;
  }
};
document.querySelector<HTMLButtonElement>("#streamcheck")!.onclick = () => {
  stop();
  paused = true;
  draw();
  const video = document.querySelector<HTMLVideoElement>("#stream")!;
  const deps = browserCapture(video, () => {});
  deps.request = async () => canvas.captureStream(2);
  session = new CaptureSession(deps, (state) => {
    result.textContent =
      state.error ||
      `${state.phase} · ${state.text} · ${state.notice} · 不同字幕 ${state.accepted}`;
  });
  void session.start();
};
window.addEventListener("pagehide", () => {
  clearInterval(timer);
  stop();
});
