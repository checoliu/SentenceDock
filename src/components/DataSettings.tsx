import { useRef, useState } from "react";
import {
  MAX_BACKUP_BYTES,
  createBackup,
  parseBackup,
  serializeBackup,
  type Backup,
  type LearningDocument,
  type WordCard,
} from "../domain";
import { Icon } from "./Icon";
export function DataSettings({
  words,
  documents,
  busy,
  onImport,
  onExportError,
}: {
  words: WordCard[];
  documents: LearningDocument[];
  busy: boolean;
  onImport: (b: Backup) => Promise<boolean>;
  onExportError: (m: string) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<Backup | null>(null);
  const [error, setError] = useState("");
  function download() {
    try {
      const blob = new Blob([serializeBackup(createBackup(words, documents))], {
        type: "application/json",
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `sentence-dock-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch {
      onExportError("导出失败，请检查浏览器下载设置后重试。");
    }
  }
  async function read(file: File | undefined) {
    setError("");
    setPreview(null);
    if (!file) return;
    try {
      if (file.size > MAX_BACKUP_BYTES)
        throw new Error("备份文件超过 10 MiB。");
      setPreview(parseBackup(await file.text()));
    } catch (e) {
      setError(e instanceof Error ? e.message : "读取文件失败。");
    } finally {
      if (input.current) input.current.value = "";
    }
  }
  return (
    <section className="wide-view settings-view">
      <div className="section-eyebrow">LOCAL BY DESIGN</div>
      <div className="view-title">
        <div>
          <h1>
            你的数据，你做主<span className="title-dot">.</span>
          </h1>
          <p>好好收藏，也安心保管。</p>
        </div>
        <div className="privacy-seal">
          <Icon name="lock" size={25} />
        </div>
      </div>
      <div className="privacy-banner">
        <Icon name="lock" size={24} />
        <div>
          <h2>只属于你的本地学习空间</h2>
          <p>
            材料、词卡和复习记录保存在当前浏览器的 IndexedDB
            中。无账号、无上传、无追踪。
          </p>
        </div>
        <span className="local-label">100% LOCAL</span>
      </div>
      <div className="data-grid">
        <article className="data-card">
          <div className="data-icon">
            <Icon name="download" size={25} />
          </div>
          <h2>带走你的学习积累</h2>
          <p>
            将 {words.length} 张词卡和 {documents.length} 篇材料导出为 JSON
            文件，保存在你选择的位置。
          </p>
          <button disabled={busy} className="button primary" onClick={download}>
            <Icon name="download" size={17} />
            导出学习数据
          </button>
        </article>
        <article className="data-card">
          <div className="data-icon">
            <Icon name="upload" size={25} />
          </div>
          <h2>让学习接着发生</h2>
          <p>
            选择 SentenceDock 备份，检查后合并到本机。已有记录保留；相同 ID
            保留更新时间较新的记录。
          </p>
          <input
            ref={input}
            type="file"
            accept=".json,application/json"
            hidden
            onChange={(e) => void read(e.target.files?.[0])}
          />
          <button
            className="button secondary"
            disabled={busy}
            onClick={() => input.current?.click()}
          >
            <Icon name="upload" size={17} />
            选择 JSON 备份
          </button>
        </article>
      </div>
      {error && (
        <div role="alert" className="error-banner">
          {error}
        </div>
      )}
      {preview && (
        <div className="import-preview">
          <div>
            <h3>备份已校验，等待你确认</h3>
            <p>
              {preview.words.length} 张词卡 · {preview.documents.length} 篇材料
              · 导出于 {new Date(preview.exportedAt).toLocaleString("zh-CN")}
            </p>
            <small>合并不会删除本机已有数据。导入内容只写入当前浏览器。</small>
          </div>
          <div>
            <button
              className="button secondary"
              onClick={() => setPreview(null)}
            >
              取消
            </button>
            <button
              className="button primary"
              disabled={busy}
              onClick={() =>
                void onImport(preview).then((ok) => {
                  if (ok) setPreview(null);
                })
              }
            >
              确认合并导入
            </button>
          </div>
        </div>
      )}
      <article className="permissions-card">
        <h2>
          <Icon name="info" size={20} /> 关于数据与权限
        </h2>
        <ul>
          <li>
            文本学习无需额外权限；字幕学习仅在主动点击后请求画面共享，不请求音频、麦克风或摄像头。停止共享会释放画面资源。
          </li>
          <li>
            本地数据上限为 10 MiB、10,000 张词卡、500
            篇材料；保存或合并超限时不写入，已有数据保留。
          </li>
          <li>
            清理网站数据、隐私模式结束或更换浏览器会影响本地记录，请定期导出备份。
          </li>
          <li>
            自动查词使用本地 Wiktionary 英汉数据（CC BY-SA
            4.0），不提供生成式翻译；手动释义优先。
          </li>
          <li>发音只使用本机英语语音；未安装时会提示，不改用联网声音。</li>
          <li>只导入你有权使用的内容。本应用不抓取字幕、歌词或外部网页。</li>
          <li>
            开发服务器仅监听
            127.0.0.1。请使用固定地址与端口；不同来源的浏览器数据相互隔离。
          </li>
        </ul>
      </article>
    </section>
  );
}
