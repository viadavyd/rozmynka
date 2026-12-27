import { describe, expect, test } from 'vitest';
import { seededRandom } from '../test-random';
import { dictionaries, generateAnagram, isCorrectAnagram } from './anagrams';

const sorted = (word: string) => [...word].sort().join('');

describe.each([
  ['українська', dictionaries.uk, /^[абвгґдеєжзиіїйклмнопрстуфхцчшщьюя]{4,7}$/],
  ['англійська', dictionaries.en, /^[a-z]{4,7}$/],
])('%s', (_, dictionary, allowed) => {
  test('словник: понад 500 різних слів по 4–7 літер, інші відповіді мають ті самі літери', () => {
    expect(dictionary.length).toBeGreaterThan(500);
    expect(new Set(dictionary.map(([word]) => word)).size).toBe(dictionary.length);
    for (const words of dictionary) {
      expect(new Set(words).size).toBe(words.length);
      for (const word of words) {
        expect(word).toMatch(allowed);
        expect(sorted(word)).toBe(sorted(words[0]!));
      }
    }
  });

  test('показані літери ті самі, що в слові, але готовим словом не є', () => {
    const random = seededRandom(7);
    const seen = new Set<string>();
    for (let i = 0; i < 10_000; i++) {
      const task = generateAnagram(dictionary, random);
      if (sorted(task.letters) !== sorted(task.words[0]!) || task.words.includes(task.letters))
        throw new Error(`${task.letters}: ${task.words}`);
      seen.add(task.words[0]!);
    }
    expect(seen.size).toBe(dictionary.length);
  });

  test('кожне слово можна перемішати', () => {
    for (const words of dictionary) generateAnagram([words], seededRandom(1));
  });
});

test('відповідь: регістр і пробіли не важливі, інше слово з тих самих літер правильне', () => {
  const task = { letters: 'набак', words: ['банка', 'кабан'] };
  expect(isCorrectAnagram(task, ' БАНКА ')).toBe(true);
  expect(isCorrectAnagram(task, 'Кабан')).toBe(true);
  expect(isCorrectAnagram(task, 'набак')).toBe(false);
  expect(isCorrectAnagram(task, 'банк')).toBe(false);
  expect(isCorrectAnagram(task, '')).toBe(false);
});
