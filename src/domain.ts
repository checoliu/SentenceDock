export type Mastery = "new" | "learning" | "mastered";
export const STATUS_LABELS: Record<Mastery, string> = {
  new: "待学习",
  learning: "学习中",
  mastered: "已掌握",
};
export interface WordCard {
  id: string;
  original: string;
  lemma: string;
  meaning: string;
  meaningOrigin?: "manual" | "dictionary";
  dictionarySource?: string;
  sentence: string;
  sourceTitle: string;
  status: Mastery;
  createdAt: number;
  updatedAt: number;
  dueAt: number | null;
  reviews: number;
}
// Future capture adapters produce this same local text contract; V0.1 only accepts manual text.
export interface LearningDocument {
  id: string;
  title: string;
  text: string;
  kind: "text";
  createdAt: number;
  updatedAt: number;
}
export interface Backup {
  version: 1;
  exportedAt: number;
  words: WordCard[];
  documents: LearningDocument[];
}
export const MAX_TEXT = 100_000;
export const MAX_BACKUP_BYTES = 10 * 1024 * 1024;
export class DataLimitError extends Error {}
export const normalizeWord = (word: string) =>
  word.trim().replace(/’/g, "'").toLowerCase();
export function splitSentences(text: string): string[] {
  const segmenter = new Intl.Segmenter("en", { granularity: "sentence" });
  return text.split(/\n+/).flatMap((line) => {
    const sentences: string[] = [];
    for (const { segment } of segmenter.segment(line)) {
      const previous = sentences.at(-1);
      // ICU splits honorifics such as 'Dr.'; join those fragments without touching decimal points.
      if (
        previous &&
        /(?:^|\s)(?:Mr|Mrs|Ms|Dr|Prof|Sr|Jr|St)\.\s*$/i.test(previous)
      )
        sentences[sentences.length - 1] += segment;
      else sentences.push(segment);
    }
    return sentences.map((s) => s.trim()).filter(Boolean);
  });
}
export function tokenize(text: string): { text: string; word: boolean }[] {
  return text
    .split(
      /((?:[A-Za-z]\.){2,}|(?:Mr|Mrs|Ms|Dr|Prof|Sr|Jr|St)\.|[A-Za-z]+(?:['’-][A-Za-z]+)*)/g,
    )
    .filter(Boolean)
    .map((text) => ({ text, word: /^[A-Za-z]/.test(text) }));
}
export function scheduleReview(
  card: WordCard,
  status: Mastery,
  now = Date.now(),
): WordCard {
  return {
    ...card,
    status,
    updatedAt: now,
    reviews: card.reviews + 1,
    dueAt:
      status === "mastered"
        ? null
        : now + (status === "learning" ? 86_400_000 : 600_000),
  };
}
export const dueWords = (words: WordCard[], now = Date.now()) =>
  words
    .filter(
      (w) => w.status !== "mastered" && w.dueAt !== null && w.dueAt <= now,
    )
    .sort((a, b) => a.dueAt! - b.dueAt!);
export function searchWords(words: WordCard[], query: string) {
  const q = query.trim().toLowerCase();
  return words.filter((w) =>
    [w.original, w.lemma, w.meaning, w.sentence, w.sourceTitle].some((s) =>
      s.toLowerCase().includes(q),
    ),
  );
}
function record(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value))
    throw new Error("备份记录格式不正确。");
  return value as Record<string, unknown>;
}
function str(value: unknown, max: number, required = false): string {
  if (
    typeof value !== "string" ||
    value.length > max ||
    (required && !value.trim())
  )
    throw new Error("备份包含空白或超长字段。");
  return value;
}
function date(value: unknown): number {
  if (
    typeof value !== "number" ||
    !Number.isSafeInteger(value) ||
    value < 0 ||
    value > 8_640_000_000_000_000
  )
    throw new Error("备份包含无效日期。");
  return value;
}
function unique<T extends { id: string }>(items: T[]): T[] {
  if (new Set(items.map((i) => i.id)).size !== items.length)
    throw new Error("备份包含重复 ID。");
  return items;
}
export function validateBackup(value: unknown): Backup {
  const b = record(value);
  if (b.version !== 1 || !Array.isArray(b.words) || !Array.isArray(b.documents))
    throw new Error("不支持的备份版本或记录格式。");
  if (b.words.length > 10_000 || b.documents.length > 500)
    throw new DataLimitError(
      "本地数据上限为 10,000 张词卡、500 篇材料，请先导出备份。此次操作未写入。",
    );
  const words = unique(
    b.words.map((value) => {
      const w = record(value);
      if (
        !["new", "learning", "mastered"].includes(w.status as string) ||
        !Number.isSafeInteger(w.reviews) ||
        (w.reviews as number) < 0
      )
        throw new Error("备份包含无效学习状态。");
      if (w.status !== "mastered" && w.dueAt === null)
        throw new Error("待复习词卡缺少到期时间。");
      if (
        w.meaningOrigin !== undefined &&
        w.meaningOrigin !== "manual" &&
        w.meaningOrigin !== "dictionary"
      )
        throw new Error("释义来源格式不正确。");
      const id = str(w.id, 160, true);
      const original = str(w.original, 100, true);
      if (id !== normalizeWord(original))
        throw new Error(
          "词卡 ID 必须与规范化后的原词一致，请使用 SentenceDock 导出的备份。",
        );
      return {
        id,
        original,
        lemma: str(w.lemma, 100, true),
        meaning: str(w.meaning, 2000),
        ...(w.meaningOrigin !== undefined
          ? { meaningOrigin: w.meaningOrigin as "manual" | "dictionary" }
          : {}),
        ...(w.dictionarySource !== undefined
          ? { dictionarySource: str(w.dictionarySource, 500, true) }
          : {}),
        sentence: str(w.sentence, MAX_TEXT, true),
        sourceTitle: str(w.sourceTitle, 200, true),
        status: w.status as Mastery,
        createdAt: date(w.createdAt),
        updatedAt: date(w.updatedAt),
        dueAt: w.dueAt === null ? null : date(w.dueAt),
        reviews: w.reviews as number,
      };
    }),
  );
  const documents = unique(
    b.documents.map((value) => {
      const d = record(value);
      if (d.kind !== "text") throw new Error("V0.1 只支持文本学习材料。");
      return {
        id: str(d.id, 160, true),
        title: str(d.title, 200, true),
        text: str(d.text, MAX_TEXT, true),
        kind: "text" as const,
        createdAt: date(d.createdAt),
        updatedAt: date(d.updatedAt),
      };
    }),
  );
  return { version: 1, exportedAt: date(b.exportedAt), words, documents };
}
export function parseBackup(json: string): Backup {
  if (new Blob([json]).size > MAX_BACKUP_BYTES)
    throw new Error("备份文件超过 10 MiB。");
  try {
    return validateBackup(JSON.parse(json));
  } catch (error) {
    if (error instanceof SyntaxError)
      throw new Error("无法解析 JSON，请选择 SentenceDock 导出的备份。");
    throw error;
  }
}
export const createBackup = (
  words: WordCard[],
  documents: LearningDocument[],
  now = Date.now(),
): Backup => ({ version: 1, exportedAt: now, words, documents });

// The same bounds apply to database writes and exported bytes, so every saved snapshot is restorable.
export function serializeBackup(backup: Backup): string {
  const json = JSON.stringify(validateBackup(backup));
  if (new Blob([json]).size > MAX_BACKUP_BYTES)
    throw new DataLimitError(
      "本地数据超过 10 MiB 备份上限，请先导出备份。此次操作未写入。",
    );
  return json;
}
