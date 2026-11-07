interface OcrSymbol {text:string;bbox:{x0:number;y0:number;x1:number;y1:number}}
export interface OcrLine {text:string;confidence:number;words?:{symbols?:OcrSymbol[]}[]}
export interface OcrText {text:string;confidence:number;rawText?:string;excludedLines?:string[]}

// English-only recognition can map square-script glyphs to Latin capitals.
// This is a conservative uncertainty gate, not a Chinese transcription model.
function uncertainScript(line:OcrLine) {
  if (!Number.isFinite(line.confidence) || line.confidence >= 45) return false;
  const symbols=(line.words??[]).flatMap(word=>word.symbols??[]).filter(symbol=>/^[A-Za-z]$/.test(symbol.text));
  if (symbols.length < 4) return false;
  const capitals=symbols.filter(symbol=>/^[A-Z]$/.test(symbol.text)).length;
  const square=symbols.filter(({bbox})=>{
    const width=bbox.x1-bbox.x0,height=bbox.y1-bbox.y0;
    return height>0 && width/height>=.8 && width/height<=1.2;
  }).length;
  return capitals/symbols.length>=.85 && square/symbols.length>=.5;
}
export function filterOcrLines<T extends OcrLine>(text:string,confidence:number,lines:T[]) {
  const excluded=lines.filter(uncertainScript);
  if (!excluded.length) return {text,confidence,lines,excludedLines:[] as string[]};
  const retained=lines.filter(line=>!excluded.includes(line));
  const weight=retained.reduce((sum,line)=>sum+line.text.trim().length,0);
  return {
    text:retained.map(line=>line.text.trimEnd()).join('\n'),
    confidence:weight?retained.reduce((sum,line)=>sum+line.confidence*line.text.trim().length,0)/weight:0,
    lines:retained,rawText:text,excludedLines:excluded.map(line=>line.text.trim()),
  };
}
