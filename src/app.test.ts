// @vitest-environment jsdom
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { startApp } from './app';
import { CORRECT_MARK_MS } from './feed';
import { kinds as allKinds } from './tasks';
import { arithmetic } from './tasks/arithmetic';
import { toFeedKind } from './tasks/task';
import { seededRandom } from './test-random';

const kinds = [toFeedKind(arithmetic)];

let root: HTMLElement;

const button = (label: string) =>
  [...root.querySelectorAll('button')].find(
    (b) => !b.hidden && (b.textContent === label || b.getAttribute('aria-label') === label),
  );
const click = (label: string) => {
  const found = button(label);
  if (!found) throw new Error(`Немає кнопки «${label}»`);
  found.click();
};
const type = (value: number) => [...String(value)].forEach(click);
const example = () => root.querySelector('.example')?.textContent ?? '';
const display = () => root.querySelector('.answer')?.textContent;
const solve = () => {
  const [left, operation, right] = example().split(' ');
  const [a, b] = [Number(left), Number(right)];
  return { '+': a + b, '−': a - b, '×': a * b, ':': a / b }[operation ?? ''] ?? NaN;
};

beforeEach(() => {
  vi.useFakeTimers();
  root = document.createElement('div');
  document.body.replaceChildren(root);
  startApp(root, kinds, seededRandom(3));
});
afterEach(() => vi.useRealTimers());

test('спочатку позначено все, без галочок «Старт» неактивний', () => {
  startApp(root, allKinds, seededRandom(3));
  const boxes = [...root.querySelectorAll('input')];
  expect([...root.querySelectorAll('label')].map((l) => l.textContent)).toEqual([
    'Рахунок',
    'Морзе українське',
    'Морзе латинське',
    'Закономірності',
    'Анаграми українські',
    'Анаграми англійські',
    "Запам'ятай послідовність",
    'Шахові пазли',
    'Міні-судоку',
  ]);
  expect(boxes.every((box) => box.checked)).toBe(true);
  expect(button('Старт')?.disabled).toBe(false);

  boxes.forEach((box) => box.click());
  expect(button('Старт')?.disabled).toBe(true);

  boxes[0]?.click();
  expect(button('Старт')?.disabled).toBe(false);
});

test('десять правильних відповідей поспіль, наступна задачка з\'являється сама', () => {
  click('Старт');
  for (let i = 0; i < 10; i++) {
    const before = example();
    type(solve());
    click('Підтвердити');
    expect(root.querySelector('[role=status]')?.textContent).toContain('Правильно');
    expect(button('Далі')).toBeUndefined();
    vi.advanceTimersByTime(CORRECT_MARK_MS);
    expect(example()).not.toBe(before);
    expect(display()).toBe('');
  }
});

test('хибна відповідь показує правильну, «Далі» веде до наступної', () => {
  click('Старт');
  const before = example();
  const answer = solve();
  type(answer === 1 ? 2 : 1);
  click('Підтвердити');

  expect(root.querySelector('.correct-answer')?.textContent).toBe(String(answer));
  expect(button('Пропустити')).toBeUndefined();
  vi.advanceTimersByTime(60_000);
  expect(example()).toBe(before);

  // Другої спроби немає.
  type(answer);
  click('Підтвердити');
  expect(root.querySelector('.feedback-wrong')).not.toBeNull();

  click('Далі');
  expect(example()).not.toBe(before);
  expect(root.querySelector('.correct-answer')).toBeNull();
  expect(button('Пропустити')).toBeDefined();
});

test('«Пропустити» одразу веде далі без показу відповіді', () => {
  click('Старт');
  const before = example();
  click('Пропустити');
  expect(example()).not.toBe(before);
  expect(root.querySelector('.correct-answer')).toBeNull();
});

test('пропуск під час позначки не перестрибує через задачку', () => {
  click('Старт');
  type(solve());
  click('Підтвердити');
  click('Пропустити');
  const current = example();
  vi.advanceTimersByTime(CORRECT_MARK_MS * 2);
  expect(example()).toBe(current);
});

test('«Вийти» повертає на старт, навіть одразу після відповіді', () => {
  click('Старт');
  type(solve());
  click('Підтвердити');
  click('Вийти');
  vi.advanceTimersByTime(CORRECT_MARK_MS * 2);
  expect(button('Старт')).toBeDefined();
  expect(example()).toBe('');
});

test('клавіатура: стирання, нуль на початку, межа довжини, порожня відповідь', () => {
  click('Старт');
  expect(button('Підтвердити')?.disabled).toBe(true);
  click('0');
  click('5');
  expect(display()).toBe('5');
  click('Стерти');
  expect(display()).toBe('');
  expect(button('Підтвердити')?.disabled).toBe(true);
  type(12345);
  expect(display()).toBe('1234');
});
