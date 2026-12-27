// @vitest-environment jsdom
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { startApp } from './app';
import { CORRECT_MARK_MS } from './feed';
import { createAnagramKinds, dictionaries } from './tasks/anagrams';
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
const input = () => root.querySelector<HTMLInputElement>('.anagram input')!;
const caption = () => root.querySelector('.caption')?.textContent;
const letters = () => root.querySelector('.letters')!.textContent!.toLowerCase();
const sorted = (word: string) => [...word].sort().join('');
const solve = () => {
  const dictionary = caption() === 'Українське слово' ? dictionaries.uk : dictionaries.en;
  return dictionary.filter(([word]) => sorted(word!) === sorted(letters())).map(([word]) => word!);
};
const answer = (text: string) => {
  input().value = text;
  input().dispatchEvent(new Event('input'));
  click('Підтвердити');
};

beforeEach(() => {
  vi.useFakeTimers();
  root = document.createElement('div');
  document.body.replaceChildren(root);
  startApp(root, createAnagramKinds().map(toFeedKind), seededRandom(4));
});
afterEach(() => vi.useRealTimers());

test('правильні відповіді обома мовами, поле лишається тим самим і у фокусі', () => {
  click('Старт');
  const field = input();
  const captions = new Set<string | null | undefined>();
  for (let i = 0; i < 20; i++) {
    captions.add(caption());
    answer(solve()[0]!.toUpperCase());
    expect(root.querySelector('.feedback-correct')).not.toBeNull();
    vi.advanceTimersByTime(CORRECT_MARK_MS);
    expect(input()).toBe(field);
    expect(document.activeElement).toBe(field);
    expect(field.value).toBe('');
  }
  expect(captions).toEqual(new Set(['Українське слово', 'Англійське слово']));
});

test('хибна відповідь показує слово, літери лишаються, «Далі» веде до наступної', () => {
  click('Старт');
  const before = letters();
  const words = solve();
  answer('?');
  expect(words).toContain(root.querySelector('.correct-answer')?.textContent?.toLowerCase());
  expect(letters()).toBe(before);
  click('Далі');
  expect(root.querySelector('.feedback-wrong')).toBeNull();
  expect(letters()).not.toBe(before);
});

test.each([
  [0, 'Англійське слово'],
  [1, 'Українське слово'],
])('кожну мову можна вимкнути окремо', (box, expected) => {
  root.querySelectorAll('input')[box]?.click();
  click('Старт');
  for (let i = 0; i < 20; i++) {
    expect(caption()).toBe(expected);
    click('Пропустити');
  }
});
