import { describe, expect, test } from 'vitest';
import { seededRandom } from '../test-random';
import { continuations, generateFor, patterns, rules, SHOWN, type Rule } from './patterns';

const samples = (rule: Rule) => {
  const random = seededRandom(1);
  return Array.from({ length: 5_000 }, () => generateFor(rule, random));
};

describe('продовження ряду', () => {
  test.each([
    ['сталий крок', [4, 11, 18, 25, 32, 39], [46]],
    ['спадний крок', [60, 50, 40, 30, 20, 10], [0]],
    ['множення', [3, 6, 12, 24, 48, 96], [192]],
    ['ділення', [729, 243, 81, 27, 9, 3], [1]],
    ['крок зростає', [2, 5, 10, 17, 26, 37], [50]],
    ['два ряди впереміш', [3, 20, 5, 16, 7, 12], [9]],
    ['сума двох попередніх', [2, 5, 7, 12, 19, 31], [50]],
    ['без правила', [1, 2, 4, 9, 3, 7], []],
  ])('%s', (_, shown, expected) => {
    expect([...continuations(shown)]).toEqual(expected);
  });
});

describe.each(rules)('правило %s', (rule) => {
  const tasks = samples(rule);

  test('продовження однозначне й збігається з відповіддю', () => {
    for (const { shown, answer } of tasks) {
      expect(shown).toHaveLength(SHOWN);
      expect([...continuations(shown)]).toEqual([answer]);
    }
  });

  test('числа цілі, не від\'ємні, відповідь уміщається на клавіатурі', () => {
    for (const { shown, answer } of tasks) {
      expect([...shown, answer].every((n) => Number.isInteger(n) && n >= 0)).toBe(true);
      expect(answer).toBeLessThanOrEqual(9999);
    }
  });
});

test('пояснення відповідає ряду', () => {
  const random = seededRandom(2);
  const { shown, explanation } = generateFor('step', random);
  const step = shown[1]! - shown[0]!;
  expect(explanation).toBe(`Щоразу ${step < 0 ? '−' : '+'}${Math.abs(step)}`);
});

test('усі правила трапляються порівну', () => {
  const random = seededRandom(3);
  const counts = new Map<string, number>();
  for (let i = 0; i < 20_000; i++) {
    const kind = patterns.generate(random).explanation.split(/[\s:]/)[0]!;
    counts.set(kind, (counts.get(kind) ?? 0) + 1);
  }
  // «Щоразу» починає пояснення двох правил: сталого кроку й множення.
  expect(counts.get('Щоразу')! / 20_000).toBeCloseTo(0.4, 1);
  for (const kind of ['Крок', 'Два', 'Сума']) expect(counts.get(kind)! / 20_000).toBeCloseTo(0.2, 1);
});
