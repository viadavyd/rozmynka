// @vitest-environment jsdom
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { startApp } from './app';
import { CORRECT_MARK_MS } from './feed';
import { CELLS, GAP_MS, LEAD_IN_MS, LIT_MS, MAX_LENGTH, memory } from './tasks/memory';
import { toFeedKind } from './tasks/task';
import { seededRandom } from './test-random';

let root: HTMLElement;

const click = (label: string) => {
  const found = [...root.querySelectorAll('button')].find((b) => !b.hidden && b.textContent === label);
  if (!found) throw new Error(`Немає кнопки «${label}»`);
  found.click();
};
const cells = () => [...root.querySelectorAll<HTMLButtonElement>('.memory .memory-cell')];
const lit = () => cells().flatMap((cell, i) => (cell.matches('.lit') ? [i] : []));
const ready = () => root.querySelector('.memory .caption')?.textContent === 'Повтори порядок';

/** Дивиться показ до кінця й повертає побачений порядок. */
const watch = () => {
  const seen: number[] = [];
  vi.advanceTimersByTime(LEAD_IN_MS);
  while (!ready()) {
    expect(lit()).toHaveLength(1);
    seen.push(...lit());
    vi.advanceTimersByTime(LIT_MS);
    expect(lit()).toEqual([]);
    if (!ready()) vi.advanceTimersByTime(GAP_MS);
  }
  return seen;
};
const tap = (cell: number) => cells()[cell]!.click();

beforeEach(() => {
  vi.useFakeTimers();
  root = document.createElement('div');
  document.body.replaceChildren(root);
  startApp(root, [toFeedKind(memory)], seededRandom(5));
  click('Старт');
});
afterEach(() => vi.useRealTimers());

test('десять послідовностей поспіль', () => {
  for (let i = 0; i < 10; i++) {
    const order = watch();
    order.forEach((cell, step) => {
      expect(root.querySelector('.feedback-correct')).toBeNull();
      tap(cell);
      expect(lit()).toHaveLength(step + 1);
    });
    expect(root.querySelector('.feedback-correct')).not.toBeNull();
    vi.advanceTimersByTime(CORRECT_MARK_MS);
    expect(ready()).toBe(false);
  }
});

test('дотики під час показу не враховуються', () => {
  for (let cell = 0; cell < CELLS; cell++) tap(cell);
  expect(lit()).toEqual([]);
  watch().forEach(tap);
  expect(root.querySelector('.feedback-correct')).not.toBeNull();
});

test('повторний дотик до натиснутої клітинки не є помилкою', () => {
  watch().forEach((cell) => {
    tap(cell);
    tap(cell);
  });
  expect(root.querySelector('.feedback-correct')).not.toBeNull();
});

test('перша помилка одразу показує правильний порядок', () => {
  const order = watch();
  tap(order[0]!);
  tap(order[2]!);

  const shown = [...root.querySelectorAll('.correct-answer .memory-cell')];
  expect(shown.map((cell) => cell.textContent)).toEqual(
    shown.map((_, cell) => (order.includes(cell) ? String(order.indexOf(cell) + 1) : '')),
  );
  expect(shown.flatMap((cell, i) => (cell.matches('.mistake') ? [i] : []))).toEqual([order[2]]);

  click('Далі');
  expect(root.querySelector('.correct-answer')).toBeNull();
  watch().forEach(tap);
  expect(root.querySelector('.feedback-correct')).not.toBeNull();
});

test('пропуск і вихід зупиняють показ', () => {
  vi.advanceTimersByTime(LEAD_IN_MS);
  const skipped = cells();
  click('Пропустити');
  vi.advanceTimersByTime((LIT_MS + GAP_MS) * 2);
  expect(skipped.filter((cell) => cell.matches('.lit'))).toHaveLength(1);

  click('Вийти');
  vi.advanceTimersByTime(LEAD_IN_MS + (LIT_MS + GAP_MS) * MAX_LENGTH);
  expect(vi.getTimerCount()).toBe(0);
});
