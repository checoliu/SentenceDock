import {
  createBackup,
  serializeBackup,
  validateBackup,
  type LearningDocument,
  type WordCard,
} from "./domain";
const request = <T>(req: IDBRequest<T>) =>
  new Promise<T>((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
const completion = (tx: IDBTransaction) =>
  new Promise<void>((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onabort = () => reject(tx.error ?? new Error("本地保存事务已中止。"));
    tx.onerror = () => reject(tx.error ?? new Error("无法写入本地数据库。"));
  });
export class LearningStore {
  private connection?: Promise<IDBDatabase>;
  constructor(public readonly name = "sentence-dock") {}
  private db(): Promise<IDBDatabase> {
    if (!this.connection) {
      this.connection = new Promise<IDBDatabase>((resolve, reject) => {
        if (typeof indexedDB === "undefined") {
          reject(new Error("浏览器不支持 IndexedDB，请使用 Mac Chrome。"));
          return;
        }
        const req = indexedDB.open(this.name, 1);
        req.onupgradeneeded = () => {
          req.result.createObjectStore("words", { keyPath: "id" });
          req.result.createObjectStore("documents", { keyPath: "id" });
        };
        req.onsuccess = () => {
          req.result.onversionchange = () => {
            req.result.close();
            this.connection = undefined;
          };
          resolve(req.result);
        };
        req.onerror = () =>
          reject(req.error ?? new Error("无法打开本地数据库。"));
        req.onblocked = () =>
          reject(
            new Error(
              "数据库升级被其他标签页阻止，请关闭其他 SentenceDock 标签页后重试。",
            ),
          );
      }).catch((error) => {
        this.connection = undefined;
        throw error;
      });
    }
    return this.connection;
  }
  private async read<T>(store: string): Promise<T[]> {
    const tx = (await this.db()).transaction(store, "readonly");
    const done = completion(tx);
    const [result] = await Promise.all([
      request(tx.objectStore(store).getAll()) as Promise<T[]>,
      done,
    ]);
    return result;
  }
  getWords() {
    return this.read<WordCard>("words");
  }
  getDocuments() {
    return this.read<LearningDocument>("documents");
  }
  private async mutate(
    change: (
      words: Map<string, WordCard>,
      documents: Map<string, LearningDocument>,
    ) => void,
  ) {
    const tx = (await this.db()).transaction(
      ["words", "documents"],
      "readwrite",
    );
    const done = completion(tx);
    const changes = Promise.all([
      request(tx.objectStore("words").getAll()) as Promise<WordCard[]>,
      request(tx.objectStore("documents").getAll()) as Promise<
        LearningDocument[]
      >,
    ]).then(([wordRows, documentRows]) => {
      try {
        const originalWords = new Map(wordRows.map((w) => [w.id, w]));
        const originalDocuments = new Map(documentRows.map((d) => [d.id, d]));
        const words = new Map(originalWords),
          documents = new Map(originalDocuments);
        change(words, documents);
        // Validate the entire post-merge state before any writes; the transaction is shared across tabs.
        serializeBackup(
          createBackup([...words.values()], [...documents.values()]),
        );
        for (const [id, word] of words)
          if (word !== originalWords.get(id)) tx.objectStore("words").put(word);
        for (const id of originalWords.keys())
          if (!words.has(id)) tx.objectStore("words").delete(id);
        for (const [id, document] of documents)
          if (document !== originalDocuments.get(id))
            tx.objectStore("documents").put(document);
      } catch (error) {
        tx.abort();
        throw error;
      }
    });
    await Promise.all([changes, done]);
  }
  saveWord(word: WordCard) {
    return this.mutate((words) => {
      words.set(word.id, word);
    });
  }
  deleteWord(id: string) {
    return this.mutate((words) => {
      words.delete(id);
    });
  }
  saveDocument(document: LearningDocument) {
    return this.mutate((_words, documents) => {
      documents.set(document.id, document);
    });
  }
  async importBackup(value: unknown) {
    const backup = validateBackup(value);
    await this.mutate((words, documents) => {
      for (const word of backup.words) {
        const current = words.get(word.id);
        if (!current || word.updatedAt > current.updatedAt)
          words.set(word.id, word);
      }
      for (const document of backup.documents) {
        const current = documents.get(document.id);
        if (!current || document.updatedAt > current.updatedAt)
          documents.set(document.id, document);
      }
    });
  }
}
export const learningStore = new LearningStore();
