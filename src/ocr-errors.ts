// Safe categories only: never include captured pixels, subtitles or arbitrary worker URLs.
export type OcrErrorCode = 'resource' | 'worker' | 'timeout' | 'stopped' | 'image';
export class OcrFailure extends Error {
  constructor(public readonly code: OcrErrorCode, message: string) {
    super(message);
    this.name = code === 'stopped' ? 'AbortError' : 'OcrFailure';
  }
}
