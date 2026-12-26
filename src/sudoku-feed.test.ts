// @vitest-environment jsdom
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { startApp } from './app';
import { CORRECT_MARK_MS } from './feed';
import { sudoku } from './tasks/sudoku';
import { solve } from './tasks/sudoku-grid';
import { toFeedKind } from './tasks/task';
import { seededRandom } from './test-random';

let root: HTMLElement;

const click = (label: string) => {
  const found = [...root.querySelectorAll('button')].find(
    (b) => b.textContent === label && !b.matches('.cell') || b.getAttribute('aria-label') === label,
  );
  if (!found) throw new Error(`Немає кнопки «${label}»`);
  found.click();
};
const cells = () => [...root.querySelectorAll<HTMLButtonElement>('.sudoku .cell')];
const grid = () => cells().map((cell) => Number(cell.textContent));
const enter = (cell: number, digit: number) => {
  cells()[cell]!.click();
  click(String(digit));
};

let solution: readonly number[];
let empty: number[];

beforeEach(() => {
  vi.useFakeTimers();
  root = document.createElement('div');
  document.body.replaceChildren(root);
  startApp(root, [toFeedKind(sudoku)], seededRandom(9));
  click('Старт');
  solution = solve(grid(), 1)[0]!;
  empty = grid().flatMap((digit, cell) => (digit ? [] : [cell]));
});
afterEach(() => vi.useRealTimers());

test('початкові цифри не змінюються, свої можна замінити й стерти', () => {
  const before = grid();
  const given = before.findIndex(Boolean);
  enter(given, (before[given]! % 6) + 1);
  cells()[given]!.click();
  click('Стерти');
  expect(grid()).toEqual(before);

  const cell = empty[0]!;
  enter(cell, 1);
  enter(cell, 2);
  expect(grid()[cell]).toBe(2);
  click('Стерти');
  expect(grid()).toEqual(before);
});

test('підсвічує рядок, стовпчик і блок вибраної клітинки', () => {
  cells()[0]!.click();
  const related = cells().flatMap((cell, i) => (cell.matches('.related') ? [i] : []));
  expect(related).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 12, 18, 24, 30]);
});

test('перевіряє лише повне поле, правильне веде далі', () => {
  const before = grid();
  empty.forEach((cell, i) => {
    expect(root.querySelector('[role=status]')?.textContent).toBe('');
    enter(cell, solution[cell]!);
    if (i < empty.length - 1) expect(root.querySelector('.feedback-correct')).toBeNull();
  });
  expect(root.querySelector('.feedback-correct')).not.toBeNull();
  vi.advanceTimersByTime(CORRECT_MARK_MS);
  expect(grid()).toContain(0);
  expect(grid()).not.toEqual(before);
});

test('хибне поле: показує правильне з позначеними помилками й «Далі»', () => {
  const wrong = empty.at(-1)!;
  for (const cell of empty) enter(cell, cell === wrong ? (solution[cell]! % 6) + 1 : solution[cell]!);

  const shown = [...root.querySelectorAll('.correct-answer .cell')];
  expect(shown.map((cell) => Number(cell.textContent))).toEqual(solution);
  expect(shown.flatMap((cell, i) => (cell.matches('.mistake') ? [i] : []))).toEqual([wrong]);

  click('Далі');
  expect(root.querySelector('.correct-answer')).toBeNull();
  expect(grid()).toContain(0);
});
