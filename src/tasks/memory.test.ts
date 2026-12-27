import { expect, test } from 'vitest';
import { seededRandom } from '../test-random';
import { CELLS, generateSequence, MAX_LENGTH, memory, MIN_LENGTH } from './memory';

const random = seededRandom(1);
const samples = Array.from({ length: 6_000 }, () => generateSequence(random));

test('клітинки в межах поля й не повторюються', () => {
  for (const sequence of samples) {
    expect(new Set(sequence).size).toBe(sequence.length);
    expect(sequence.every((cell) => Number.isInteger(cell) && cell >= 0 && cell < CELLS)).toBe(true);
  }
});

test('усі довжини й усі перші клітинки трапляються порівну', () => {
  const share = (fits: (sequence: readonly number[]) => boolean) =>
    samples.filter(fits).length / samples.length;
  for (let length = MIN_LENGTH; length <= MAX_LENGTH; length++)
    expect(Math.abs(share((s) => s.length === length) - 1 / 3)).toBeLessThan(0.03);
  for (let cell = 0; cell < CELLS; cell++)
    expect(Math.abs(share((s) => s[0] === cell) - 1 / CELLS)).toBeLessThan(0.03);
});

test('правильний лише повний збіг порядку', () => {
  expect(memory.isCorrect([3, 1, 8, 0], [3, 1, 8, 0])).toBe(true);
  expect(memory.isCorrect([3, 1, 8, 0], [3, 8, 1, 0])).toBe(false);
  expect(memory.isCorrect([3, 1, 8, 0], [3, 1])).toBe(false);
});
