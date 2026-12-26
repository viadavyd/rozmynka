import { describe, expect, test } from 'vitest';
import { chooseKind } from './choose-kind';
import { kinds } from './tasks';
import type { FeedKind } from './tasks/task';
import { seededRandom } from './test-random';

const DRAWS = 40_000;
const only = (...ids: string[]) => kinds.filter((kind) => ids.includes(kind.id));

function draw(selected: readonly FeedKind[]): string[] {
  const random = seededRandom(7);
  let previous: FeedKind | undefined;
  return Array.from({ length: DRAWS }, () => {
    previous = chooseKind(random, selected, previous);
    return previous.id;
  });
}
const share = (ids: string[], id: string) => ids.filter((other) => other === id).length / DRAWS;

describe('вибір виду', () => {
  test.each([
    ['усі види', kinds],
    ['судоку й один вид', only('arithmetic', 'sudoku')],
  ])('%s: судоку одне на вісім, ніколи двічі поспіль, решта порівну', (_, selected) => {
    const ids = draw(selected);
    expect(share(ids, 'sudoku')).toBeCloseTo(1 / 8, 2);
    expect(ids.some((id, i) => id === 'sudoku' && ids[i + 1] === 'sudoku')).toBe(false);
    for (const { id } of selected.filter((kind) => kind.id !== 'sudoku'))
      expect(Math.abs(share(ids, id) - 7 / 8 / (selected.length - 1))).toBeLessThan(0.01);
  });

  test('лише судоку: іде тільки воно', () => {
    expect(new Set(draw(only('sudoku')))).toEqual(new Set(['sudoku']));
  });

  test('без судоку решта ділять усе порівну', () => {
    const selected = only('arithmetic', 'morse-uk', 'morse-latin');
    const ids = draw(selected);
    for (const { id } of selected) expect(Math.abs(share(ids, id) - 1 / 3)).toBeLessThan(0.01);
  });
});
