// @vitest-environment jsdom
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { startApp } from './app';
import { CORRECT_MARK_MS } from './feed';
import { continuations, patterns } from './tasks/patterns';
import { toFeedKind } from './tasks/task';
import { seededRandom } from './test-random';

let root: HTMLElement;

const click = (label: string) => {
  const found = [...root.querySelectorAll('button')].find(
    (b) => !b.hidden && (b.textContent === label || b.getAttribute('aria-label') === label),
  );
  if (!found) throw new Error(`Немає кнопки «${label}»`);
  found.click();
};
const enter = (value: number) => {
  [...String(value)].forEach(click);
  click('Підтвердити');
};
const row = () => root.querySelector('.pattern')!.textContent!;
const answer = () => [...continuations(row().match(/\d+/g)!.map(Number))][0]!;

beforeEach(() => {
  vi.useFakeTimers();
  root = document.createElement('div');
  document.body.replaceChildren(root);
  startApp(root, [toFeedKind(patterns)], seededRandom(5));
  click('Старт');
});
afterEach(() => vi.useRealTimers());

test('десять правильних відповідей поспіль', () => {
  for (let i = 0; i < 10; i++) {
    const before = row();
    expect(before).toMatch(/^(\d+, ){6}\?$/);
    enter(answer());
    expect(root.querySelector('.feedback-correct')).not.toBeNull();
    vi.advanceTimersByTime(CORRECT_MARK_MS);
    expect(row()).not.toBe(before);
  }
});

test('хибна відповідь показує правильне число й правило', () => {
  const right = answer();
  enter(right + 1);
  expect(root.querySelector('.correct-answer div')?.textContent).toBe(String(right));
  expect(root.querySelector('.rule')?.textContent).not.toBe('');
  click('Далі');
  expect(root.querySelector('.correct-answer')).toBeNull();
});
