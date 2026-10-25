import {useState} from 'react';
import {previewOCR,type OCRReview} from '../ai/ocr-review';
export function OCRReviewPanel({review}:{review:OCRReview}){
 const [edits,setEdits]=useState(review.edits);
 return <div aria-label="OCR校对记录"><p>{review.note}</p>{edits.length>0&&<><blockquote aria-label="校对预览">{previewOCR(review.original,edits)}</blockquote><ul>{edits.map(e=><li key={e.id}><code>{JSON.stringify(e.before)} → {JSON.stringify(e.after)}</code> <small>原文 {e.start}–{e.end}；{e.evidence}</small><button onClick={()=>setEdits(all=>all.map(x=>x.id===e.id?{...x,applied:!x.applied}:x))}>{e.applied?'撤销此项':e.auto?'恢复此项':'确认此项'}</button></li>)}</ul></>}<p>原始字幕保持不变，校对预览不写入学习库。</p></div>;
}
