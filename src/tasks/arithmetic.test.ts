import { describe, expect, test } from 'vitest';
import { seededRandom } from '../test-random';
import { arithmetic, generateFor, operations, type Operation } from './arithmetic';

const samples = (operation: Operation) => {
  const random = seededRandom(1);
  return Array.from({ length: 20_000 }, () => generateFor(operation, random));
};
const range = (values: number[]) => [Math.min(...values), Math.max(...values)];

describe('межі чисел', () => {
  test('додавання: доданки дво- й трицифрові', () => {
    const tasks = samples('+');
    expect(range(tasks.map((t) => t.left))).toEqual([10, 999]);
    expect(range(tasks.map((t) => t.right))).toEqual([10, 999]);
    expect(tasks.every((t) => t.answer === t.left + t.right)).toBe(true);
  });

  test("віднімання: числа дво- й трицифрові, результат не від'ємний", () => {
    const tasks = samples('−');
    expect(range(tasks.flatMap((t) => [t.left, t.right]))).toEqual([10, 999]);
    expect(tasks.every((t) => t.answer === t.left - t.right && t.answer >= 0)).toBe(true);
  });

  test('множення: двоцифрове на одноцифрове', () => {
    const tasks = samples('×');
    expect(range(tasks.map((t) => t.left))).toEqual([10, 99]);
    expect(range(tasks.map((t) => t.right))).toEqual([2, 9]);
    expect(tasks.every((t) => t.answer === t.left * t.right)).toBe(true);
  });

  test('ділення: без остачі, дільник одноцифровий', () => {
    const tasks = samples(':');
    expect(range(tasks.map((t) => t.right))).toEqual([2, 9]);
    expect(range(tasks.map((t) => t.answer))).toEqual([2, 99]);
    expect(tasks.every((t) => t.left % t.right === 0 && t.answer === t.left / t.right)).toBe(true);
  });
});

test('трапляються всі чотири дії приблизно порівну', () => {
  const random = seededRandom(2);
  const counts = new Map<Operation, number>();
  for (let i = 0; i < 4000; i++) {
    const { operation } = arithmetic.generate(random);
    counts.set(operation, (counts.get(operation) ?? 0) + 1);
  }
  for (const operation of operations) {
    expect(counts.get(operation)).toBeGreaterThan(850);
    expect(counts.get(operation)).toBeLessThan(1150);
  }
});

test('приймає лише правильну відповідь', () => {
  const task = { left: 84, operation: ':', right: 7, answer: 12 } as const;
  expect(arithmetic.isCorrect(task, 12)).toBe(true);
  expect(arithmetic.isCorrect(task, 13)).toBe(false);
});
