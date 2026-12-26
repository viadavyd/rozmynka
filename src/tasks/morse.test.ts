import { describe, expect, test } from 'vitest';
import { seededRandom } from '../test-random';
import { generateMorse, isCorrectMorse } from './morse';
import { encode, latin, ukrainian, type Alphabet } from './morse-code';
import { timeline } from './morse-player';

const codes = (alphabet: Alphabet) => [...alphabet.codes].map(([l, c]) => `${l}${c}`).join(' ');

test('коди всіх літер латинської абетки', () => {
  expect(codes(latin)).toBe(
    'a.- b-... c-.-. d-.. e. f..-. g--. h.... i.. j.--- k-.- l.-.. m-- n-. o--- p.--. ' +
      'q--.- r.-. s... t- u..- v...- w.-- x-..- y-.-- z--..',
  );
});

test('коди всіх літер української абетки', () => {
  expect(codes(ukrainian)).toBe(
    'а.- б-... в.-- г--. ґ--. д-.. е. є..-.. ж...- з--.. и-.-- і.. ї.---. й.--- к-.- л.-.. ' +
      'м-- н-. о--- п.--. р.-. с... т- у..- ф..-. х.... ц-.-. ч---. ш---- щ--.- ь-..- ю..-- я.-.-',
  );
  expect(ukrainian.codes.size).toBe(33);
});

test('однаковий код мають лише Г і Ґ', () => {
  expect(new Set(latin.codes.values()).size).toBe(26);
  expect(new Set(ukrainian.codes.values()).size).toBe(32);
});

describe.each([
  ['українська', ukrainian],
  ['латинська', latin],
])('%s абетка', (_, alphabet) => {
  test('словник: щонайменше 100 різних слів по 3–5 літер цієї абетки', () => {
    expect(alphabet.words.length).toBeGreaterThanOrEqual(100);
    expect(new Set(alphabet.words).size).toBe(alphabet.words.length);
    for (const word of alphabet.words) {
      expect(word).toMatch(/^.{3,5}$/u);
      expect(encode(alphabet, word), word).toBeDefined();
    }
  });

  test('літери й слова трапляються порівну, усі літери досяжні', () => {
    const random = seededRandom(5);
    const tasks = Array.from({ length: 4000 }, () => generateMorse(alphabet, random));
    const letters = tasks.filter((task) => task.text.length === 1);
    expect(letters.length).toBeGreaterThan(1850);
    expect(letters.length).toBeLessThan(2150);
    expect(new Set(letters.map((task) => task.text)).size).toBe(alphabet.codes.size);
    expect(tasks.every((task) => isCorrectMorse(alphabet, task, task.text))).toBe(true);
  });
});

test('відповідь: регістр і пробіли не важливі, Г і Ґ взаємозамінні', () => {
  const task = { text: 'кіт', code: '-.- .. -' };
  expect(isCorrectMorse(ukrainian, task, ' КІТ ')).toBe(true);
  expect(isCorrectMorse(ukrainian, task, 'кит')).toBe(false);
  expect(isCorrectMorse(ukrainian, task, 'kit')).toBe(false);
  expect(isCorrectMorse(ukrainian, task, '')).toBe(false);
  expect(isCorrectMorse(ukrainian, { text: 'ґ', code: '--.' }, 'г')).toBe(true);
  expect(isCorrectMorse(ukrainian, { text: 'г', code: '--.' }, 'Ґ')).toBe(true);
});

test('звук: тире втричі довше за крапку, між літерами три крапки', () => {
  const units = timeline('.- .').map((t) => [t.start, t.duration].map((s) => Math.round(s * 10)));
  expect(units).toEqual([
    [0, 1],
    [2, 3],
    [8, 1],
  ]);
});
