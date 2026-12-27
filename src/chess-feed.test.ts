// @vitest-environment jsdom
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { startApp } from './app';
import { CORRECT_MARK_MS } from './feed';
import { chess, REPLY_MS } from './tasks/chess';
import { parsePuzzle, type ChessTask } from './tasks/chess-puzzle';
import { toFeedKind } from './tasks/task';
import { seededRandom } from './test-random';

const mateInTwo = parsePuzzle(
  '00sHx,q3k1nr/1pp1nQpp/3p4/1P2p3/4P3/B1PP1b2/B5PP/5K2 b k - 0 17,e8d7 a2e6 d7d8 f7f8',
);
const promotion: ChessTask = {
  id: 'promotion',
  fen: '8/P6k/8/8/8/8/8/K7 w - - 0 1',
  opponentMove: 'g7h7',
  solution: ['a7a8q'],
};
const forBlack: ChessTask = {
  id: 'black',
  fen: 'rr4k1/8/8/8/8/8/5PPP/6K1 b - - 0 1',
  opponentMove: 'h1g1',
  solution: ['a8a1'],
};

let root: HTMLElement;

const start = (task: ChessTask) =>
  startApp(root, [toFeedKind({ ...chess, generate: () => task })], seededRandom(1));
const button = (label: string) =>
  [...root.querySelectorAll('button')].find((b) => !b.hidden && b.textContent === label);
const click = (label: string) => {
  const found = button(label);
  if (!found) throw new Error(`Немає кнопки «${label}»`);
  found.click();
};
const square = (name: string) => root.querySelector<HTMLButtonElement>(`.task [aria-label^="${name}:"]`)!;
const label = (name: string) => square(name).getAttribute('aria-label');
const tap = (...names: string[]) => names.forEach((name) => square(name).click());
const marked = (className: string) =>
  [...root.querySelectorAll(`.task .square.${className}`)].map((s) => s.getAttribute('aria-label')!.slice(0, 2)).sort();

beforeEach(() => {
  vi.useFakeTimers();
  root = document.createElement('div');
  document.body.replaceChildren(root);
});
afterEach(() => vi.useRealTimers());

test('дошка з боку гравця, підписано хід, підсвічено хід суперника', () => {
  start(mateInTwo);
  click('Старт');
  expect(root.querySelector('.caption')?.textContent).toBe('Хід білих');
  expect(root.querySelector('.task .square')?.getAttribute('aria-label')).toMatch(/^a8:/);
  expect(marked('moved')).toEqual(['d7', 'e8']);

  start(forBlack);
  click('Старт');
  expect(root.querySelector('.caption')?.textContent).toBe('Хід чорних');
  expect(root.querySelector('.task .square')?.getAttribute('aria-label')).toMatch(/^h1:/);
});

test('дотик вибирає фігуру, змінює й знімає вибір, недозволений хід нічого не псує', () => {
  start(mateInTwo);
  click('Старт');
  tap('a2');
  expect(marked('target')).toEqual(['b1', 'b3', 'c4', 'd5', 'e6']);
  tap('h2');
  expect(marked('target')).toEqual(['h3', 'h4']);
  tap('h2');
  expect(marked('target')).toEqual([]);
  tap('h2', 'a8');
  expect(marked('target')).toEqual([]);
  expect(root.querySelector('[role=status]')?.textContent).toBe('');
  expect(label('h2')).toBe('h2: пішак, білі');
});

test('суперник відповідає сам, останній правильний хід веде далі', () => {
  start(mateInTwo);
  click('Старт');
  tap('a2', 'e6');
  expect(label('e6')).toBe('e6: слон, білі');
  expect(root.querySelector<HTMLElement>('.chess')!.inert).toBe(true);
  expect(label('d7')).toBe('d7: король, чорні');
  vi.advanceTimersByTime(REPLY_MS);
  expect(label('d8')).toBe('d8: король, чорні');
  expect(root.querySelector<HTMLElement>('.chess')!.inert).toBe(false);

  tap('f7', 'f8');
  expect(root.querySelector('.feedback-correct')).not.toBeNull();
  vi.advanceTimersByTime(CORRECT_MARK_MS);
  expect(root.querySelector('.feedback-correct')).toBeNull();
  expect(label('a2')).toBe('a2: слон, білі');
});

test('хибний хід показує правильний і решту розв\'язку', () => {
  start(mateInTwo);
  click('Старт');
  tap('h2', 'h3');
  expect(root.querySelector('.solution')?.textContent).toBe('♗e6+ ♔d8 ♕f8#');
  const shown = [...root.querySelectorAll('.correct-answer .square.moved')];
  expect(shown.map((s) => s.getAttribute('aria-label'))).toEqual(['e6: порожньо', 'a2: слон, білі']);
  click('Далі');
  expect(root.querySelector('.correct-answer')).toBeNull();
  expect(label('h2')).toBe('h2: пішак, білі');
});

test('для перетворення треба вибрати фігуру', () => {
  start(promotion);
  click('Старт');
  tap('a7', 'a8');
  expect(root.querySelector('[role=status]')?.textContent).toBe('');
  const choices = [...root.querySelectorAll<HTMLButtonElement>('.promotion button')];
  expect(choices).toHaveLength(4);
  choices[0]!.click();
  expect(root.querySelector('.feedback-correct')).not.toBeNull();
  expect(label('a8')).toBe('a8: ферзь, білі');
});

test('пропуск і вихід скасовують відповідь суперника', () => {
  start(mateInTwo);
  click('Старт');
  tap('a2', 'e6');
  click('Пропустити');
  vi.advanceTimersByTime(REPLY_MS * 2);
  expect(label('a2')).toBe('a2: слон, білі');
  expect(label('d8')).toBe('d8: порожньо');

  tap('a2', 'e6');
  click('Вийти');
  expect(vi.getTimerCount()).toBe(0);
  expect(button('Старт')).toBeDefined();
});
