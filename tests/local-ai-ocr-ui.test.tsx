// @vitest-environment jsdom
import {afterEach,expect,it} from 'vitest';
import {cleanup,fireEvent,render,screen} from '@testing-library/react';
import {OCRReviewPanel} from '../src/components/OCRReviewPanel';
import {reviewOCR} from '../src/ai/ocr-review';
afterEach(cleanup);
it('keeps the original intact, independently undoes spacing, and requires confirmation for shape changes',()=>{const raw='We  arrived.',review=reviewOCR(raw,{decision:'suggest',suggestion:'We arrived.',reason_zh:'空格'});render(<OCRReviewPanel review={review}/>);expect(screen.getByLabelText('校对预览').textContent).toBe('We arrived.');fireEvent.click(screen.getByRole('button',{name:'撤销此项'}));expect(screen.getByLabelText('校对预览').textContent).toBe(raw);expect(review.original).toBe(raw);expect(screen.getByText(/原始字幕保持不变/)).toBeTruthy();});
it('never presents an unsafe year/name guess as an apply action',()=>{render(<OCRReviewPanel review={reviewOCR('We meet in 20?6.',{decision:'suggest',suggestion:'We meet in 2016.',reason_zh:'猜测'})}/>);expect(screen.queryByRole('button')).toBeNull();expect(screen.getByText(/越过保守/)).toBeTruthy();});
it('a visual character suggestion starts unapplied and can be confirmed and undone',()=>{render(<OCRReviewPanel review={reviewOCR('I l0ve English.',{decision:'suggest',suggestion:'I love English.',reason_zh:'字形'})}/>);expect(screen.getByLabelText('校对预览').textContent).toBe('I l0ve English.');fireEvent.click(screen.getByRole('button',{name:'确认此项'}));expect(screen.getByLabelText('校对预览').textContent).toBe('I love English.');fireEvent.click(screen.getByRole('button',{name:'撤销此项'}));expect(screen.getByLabelText('校对预览').textContent).toBe('I l0ve English.');});
