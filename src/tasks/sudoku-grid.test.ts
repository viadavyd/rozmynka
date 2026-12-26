import { expect, test } from 'vitest';
import { seededRandom } from '../test-random';
import { blockOf, CELLS, columnOf, generatePuzzle, MAX_GIVENS, MIN_GIVENS, rowOf, solve } from './sudoku-grid';

/** Незалежний від генератора підрахунок розв'язків: простий перебір клітинок по черзі. */
function countSolutions(grid: number[], from = 0): number {
  const cell = grid.indexOf(0, from);
  if (cell === -1) return 1;
  let count = 0;
  for (let digit = 1; digit <= 6 && count < 2; digit++) {
    const clash = grid.some(
      (other, i) =>
        other === digit &&
        (rowOf(i) === rowOf(cell) || columnOf(i) === columnOf(cell) || blockOf(i) === blockOf(cell)),
    );
    if (clash) continue;
    grid[cell] = digit;
    count += countSolutions(grid, cell + 1);
    grid[cell] = 0;
  }
  return count;
}

test('блоки: 2 рядки × 3 стовпчики', () => {
  expect(Array.from({ length: CELLS }, (_, cell) => blockOf(cell)).join('')).toBe(
    '000111' + '000111' + '222333' + '222333' + '444555' + '444555',
  );
});

test('1000 полів мають рівно один розв\'язок', () => {
  const random = seededRandom(11);
  const seen = new Set<string>();
  const counts = new Set<number>();
  for (let i = 0; i < 1000; i++) {
    const { givens, solution } = generatePuzzle(random);
    for (const unit of [rowOf, columnOf, blockOf])
      expect(new Set(solution.map((digit, cell) => `${unit(cell)}:${digit}`)).size).toBe(CELLS);
    expect(givens.every((digit, cell) => digit === 0 || digit === solution[cell])).toBe(true);
    expect(countSolutions([...givens])).toBe(1);
    counts.add(givens.filter(Boolean).length);
    seen.add(givens.join(''));
  }
  expect([...counts].sort()).toEqual([MIN_GIVENS, 15, MAX_GIVENS]);
  expect(seen.size).toBe(1000);
});

test('пошук помічає другий розв\'язок', () => {
  expect(solve(Array<number>(CELLS).fill(0), 2)).toHaveLength(2);
});
