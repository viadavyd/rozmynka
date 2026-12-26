import type { Random } from './tasks/task';

/** Ціле число від min до max, обидві межі включно. */
export function randomInt(random: Random, min: number, max: number): number {
  return min + Math.floor(random() * (max - min + 1));
}

export function pick<T>(random: Random, items: readonly T[]): T {
  const item = items[randomInt(random, 0, items.length - 1)];
  if (item === undefined) throw new Error('Немає з чого вибирати');
  return item;
}
