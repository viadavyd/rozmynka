import { randomInt } from '../random';
import type { Random } from './task';

/** Поле 6×6 рядок за рядком, 0 означає порожню клітинку. */
export type Grid = readonly number[];

export const SIZE = 6;
export const CELLS = SIZE * SIZE;
const BLOCK_ROWS = 2;
const BLOCK_COLUMNS = 3;
const ALL_DIGITS = 0b1111110;

export const rowOf = (cell: number): number => Math.floor(cell / SIZE);
export const columnOf = (cell: number): number => cell % SIZE;
export const blockOf = (cell: number): number =>
  Math.floor(rowOf(cell) / BLOCK_ROWS) * (SIZE / BLOCK_COLUMNS) +
  Math.floor(columnOf(cell) / BLOCK_COLUMNS);

/** Чи стоять клітинки в одному рядку, стовпчику або блоці. */
export const related = (a: number, b: number): boolean =>
  rowOf(a) === rowOf(b) || columnOf(a) === columnOf(b) || blockOf(a) === blockOf(b);

const peers = Array.from({ length: CELLS }, (_, cell) =>
  Array.from({ length: CELLS }, (_, other) => other).filter(
    (other) => other !== cell && related(cell, other),
  ),
);

function shuffled(random: Random, items: readonly number[]): number[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = randomInt(random, 0, i);
    [result[i], result[j]] = [result[j]!, result[i]!];
  }
  return result;
}

function candidates(grid: Grid, cell: number): number[] {
  let free = ALL_DIGITS;
  for (const peer of peers[cell]!) free &= ~(1 << grid[peer]!);
  return [1, 2, 3, 4, 5, 6].filter((digit) => free & (1 << digit));
}

/** Шукає розв'язки, доки не набереться limit. З random перебирає цифри у випадковому порядку. */
export function solve(grid: Grid, limit: number, random?: Random): Grid[] {
  const work = [...grid];
  const found: Grid[] = [];

  const search = (): void => {
    // Клітинка з найменшим вибором швидше веде до розв'язку або глухого кута.
    let best = -1;
    let options: number[] = [];
    for (let cell = 0; cell < CELLS; cell++) {
      if (work[cell] !== 0) continue;
      const digits = candidates(work, cell);
      if (best === -1 || digits.length < options.length) {
        best = cell;
        options = digits;
      }
      if (options.length <= 1) break;
    }
    if (best === -1) {
      found.push([...work]);
      return;
    }
    for (const digit of random ? shuffled(random, options) : options) {
      work[best] = digit;
      search();
      if (found.length >= limit) break;
    }
    work[best] = 0;
  };

  search();
  return found;
}

export interface Puzzle {
  readonly givens: Grid;
  readonly solution: Grid;
}

export const MIN_GIVENS = 14;
export const MAX_GIVENS = 16;

/** Заповнює поле й прибирає цифри, доки розв'язок лишається єдиним. */
export function generatePuzzle(random: Random): Puzzle {
  const target = randomInt(random, MIN_GIVENS, MAX_GIVENS);
  for (;;) {
    const solution = solve(Array<number>(CELLS).fill(0), 1, random)[0]!;
    const givens = [...solution];
    let left = CELLS;
    for (const cell of shuffled(random, [...givens.keys()])) {
      if (left === target) break;
      givens[cell] = 0;
      if (solve(givens, 2).length === 1) left--;
      else givens[cell] = solution[cell]!;
    }
    // Зрідка поле не вдається спростити до потрібного: беремо інше.
    if (left === target) return { givens, solution };
  }
}
