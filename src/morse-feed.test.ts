// @vitest-environment jsdom
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { startApp } from './app';
import { CORRECT_MARK_MS } from './feed';
import { createMorseKinds } from './tasks/morse';
import { latin, ukrainian } from './tasks/morse-code';
import { toFeedKind } from './tasks/task';
import { seededRandom } from './test-random';

const player = { unlock: vi.fn(), play: vi.fn<(code: string) => void>(), stop: vi.fn() };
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
const input = () => root.querySelector<HTMLInputElement>('.morse input')!;
const caption = () => root.querySelector('.caption')?.textContent;
const lastCode = () => player.play.mock.lastCall?.[0] ?? '';
const solve = () => {
  const { codes } = caption() === 'Українська абетка' ? ukrainian : latin;
  return lastCode()
    .split(' ')
    .map((code) => [...codes].find(([, c]) => c === code)?.[0])
    .join('');
};
const answer = (text: string) => {
  input().value = text;
  input().dispatchEvent(new Event('input'));
  click('Підтвердити');
};

beforeEach(() => {
  vi.useFakeTimers();
  vi.clearAllMocks();
  root = document.createElement('div');
  document.body.replaceChildren(root);
  startApp(root, createMorseKinds(player).map(toFeedKind), seededRandom(4));
});
afterEach(() => vi.useRealTimers());

test('«Старт» дозволяє звук і програє код, «Повторити» програє той самий', () => {
  expect(player.unlock).not.toHaveBeenCalled();
  click('Старт');
  expect(player.unlock).toHaveBeenCalled();
  expect(player.play).toHaveBeenCalledTimes(1);
  const code = lastCode();
  click('Повторити');
  expect(player.play).toHaveBeenCalledTimes(2);
  expect(lastCode()).toBe(code);
  expect(root.querySelector('.code')).toBeNull();
});

test('правильні відповіді обома абетками, поле лишається тим самим і у фокусі', () => {
  click('Старт');
  const field = input();
  const captions = new Set<string | null | undefined>();
  for (let i = 0; i < 20; i++) {
    captions.add(caption());
    answer(solve().toUpperCase());
    expect(root.querySelector('[role=status]')?.textContent).toContain('Правильно');
    expect(document.activeElement).toBe(field);
    vi.advanceTimersByTime(CORRECT_MARK_MS);
    expect(input()).toBe(field);
    expect(document.activeElement).toBe(field);
    expect(field.value).toBe('');
  }
  expect(captions).toEqual(new Set(['Українська абетка', 'Латинська абетка']));
});

test('хибна відповідь спиняє звук, показує правильну й не дає другої спроби', () => {
  click('Старт');
  const right = solve();
  player.stop.mockClear();
  answer('?');
  expect(player.stop).toHaveBeenCalled();
  expect(root.querySelector('.correct-answer p')?.textContent).toBe(right.toUpperCase());

  input().value = right;
  input().dispatchEvent(new Event('input'));
  expect(input().value).toBe('?');
  click('Підтвердити');
  expect(root.querySelector('.feedback-wrong')).not.toBeNull();

  click('Далі');
  expect(root.querySelector('.feedback-wrong')).toBeNull();
  expect(input().value).toBe('');
});

test('тихий режим показує код без звуку й діє до кінця сеансу', () => {
  click('Старт');
  const code = lastCode();
  player.stop.mockClear();
  click('Тихий режим');
  expect(player.stop).toHaveBeenCalled();
  const text = root.querySelector('.code')?.textContent?.trim();
  expect(text?.replaceAll('•', '.').replaceAll('−', '-')).toBe(code);

  click('Пропустити');
  click('Вийти');
  click('Старт');
  expect(player.play).toHaveBeenCalledTimes(1);
  expect(root.querySelector('.code')).not.toBeNull();

  click('Увімкнути звук');
  expect(player.play).toHaveBeenCalledTimes(2);
  expect(root.querySelector('.code')).toBeNull();
});

test.each(['Пропустити', 'Вийти'])('«%s» спиняє звук', (label) => {
  click('Старт');
  const order: string[] = [];
  player.stop.mockImplementation(() => void order.push('stop'));
  player.play.mockImplementation(() => void order.push('play'));
  click(label);
  expect(order).toEqual(label === 'Вийти' ? ['stop'] : ['stop', 'play']);
});

test('порожню відповідь не можна підтвердити', () => {
  click('Старт');
  expect(button('Підтвердити')?.disabled).toBe(true);
  input().value = ' ';
  input().dispatchEvent(new Event('input'));
  expect(button('Підтвердити')?.disabled).toBe(true);
});

test('кожну абетку можна ввімкнути окремо', () => {
  root.querySelectorAll('input')[0]?.click();
  click('Старт');
  for (let i = 0; i < 20; i++) {
    expect(caption()).toBe('Латинська абетка');
    click('Пропустити');
  }
});
