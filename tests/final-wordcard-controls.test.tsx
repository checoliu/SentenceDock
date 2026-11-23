// @vitest-environment jsdom
import {afterEach, expect, it, vi} from 'vitest';
import {cleanup, fireEvent, render, screen} from '@testing-library/react';
import {SubtitleModeMenu} from '../src/components/SubtitleModeMenu';
import {formatLearningPOS} from '../src/word-presentation';

afterEach(cleanup);
it('distinguishes source-marked modals from ordinary verbs and nouns in presentation', () => {
  expect(formatLearningPOS('verb', ['modal'])).toBe('modal v.');
  expect(formatLearningPOS('verb', ['transitive'])).toBe('vt.');
  expect(formatLearningPOS('noun')).toBe('n.');
  expect(formatLearningPOS('article')).toBe('art.');
  expect(formatLearningPOS('adj')).toBe('adj.');
});
it('supports empty navigation, selection, Escape and outside dismissal without changing the mode', () => {
  const change = vi.fn();
  render(<><SubtitleModeMenu value="segments" onChange={change}/><button>外部按钮</button></>);
  const control = screen.getByRole('combobox');
  fireEvent.click(control);
  expect(screen.getByRole('option', {name: '智能分段'}).getAttribute('aria-selected')).toBe('true');
  fireEvent.keyDown(control, {key: 'ArrowUp'});
  fireEvent.keyDown(control, {key: 'Escape'});
  expect(screen.queryByRole('listbox')).toBeNull();
  expect(change).not.toHaveBeenCalled();
  fireEvent.click(control);
  fireEvent.pointerDown(screen.getByRole('button', {name: '外部按钮'}));
  expect(screen.queryByRole('listbox')).toBeNull();
  fireEvent.click(control);
  fireEvent.keyDown(control, {key: 'ArrowDown'});
  fireEvent.keyDown(control, {key: ' '});
  expect(change).toHaveBeenCalledWith('continuous');
  expect(document.activeElement).toBe(control);
});
