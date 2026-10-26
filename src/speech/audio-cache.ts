// Bounded in-memory LRU; the optional persistent cache is a separate layer.
export class SpeechAudioCache<T extends { audio: Float32Array }> {
  private values = new Map<string, { value: T; time: number }>();
  private bytes = 0;
  constructor(
    private maxEntries = 32,
    private maxBytes = 20 * 1024 * 1024,
    private ttl = 5 * 60 * 1000,
    private now = () => Date.now(),
  ) {}
  peek(key:string):T|undefined{const row=this.values.get(key);if(!row)return;if(this.now()-row.time>this.ttl){this.remove(key);return;}return row.value;}
  get(key: string): T | undefined {
    const row = this.values.get(key);
    if (!row) return;
    if (this.now() - row.time > this.ttl) {
      this.remove(key);
      return;
    }
    this.values.delete(key);
    this.values.set(key, row);
    return row.value;
  }
  set(key: string, value: T) {
    this.remove(key);
    for(const [id,row] of this.values)if(this.now()-row.time>this.ttl)this.remove(id);
    if (value.audio.byteLength > this.maxBytes) return;
    this.values.set(key, { value, time: this.now() });
    this.bytes += value.audio.byteLength;
    while (this.values.size > this.maxEntries || this.bytes > this.maxBytes)
      this.remove(this.values.keys().next().value!);
  }
  private remove(key: string) {
    const row = this.values.get(key);
    if (row) this.bytes -= row.value.audio.byteLength;
    this.values.delete(key);
  }
  stats() { return { entries: this.values.size, bytes: this.bytes, limit: this.maxBytes }; }
  clear() {
    this.values.clear();
    this.bytes = 0;
  }
}
