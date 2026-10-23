import { expect, it } from "vitest";
import { TextSplitterStream } from "kokoro-js";
it.each([
  "beautiful",
  "realize",
  "comfortable",
  "vocabulary",
  "schedule",
  "let's",
  "understood",
  "I realized that learning English could be interesting.",
])("locked Kokoro splitter flushes and terminates for %s", async (text) => {
  const stream = new TextSplitterStream();
  stream.push(text);
  stream.close();
  const chunks = [];
  for await (const chunk of stream) chunks.push(chunk);
  expect(chunks.join(" ")).toBe(text);
});
