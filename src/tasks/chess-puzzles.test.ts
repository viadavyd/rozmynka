import { Chess } from 'chess.js';
import { expect, test } from 'vitest';
import { judge, parsePuzzle, play } from './chess-puzzle';
import puzzles from './chess-puzzles.txt?raw';

const lines = puzzles.trim().split('\n');

test('у добірці 2000 різних пазлів', () => {
  expect(lines).toHaveLength(2000);
  expect(new Set(lines.map((line) => line.split(',')[0])).size).toBe(2000);
});

test('кожен пазл має правильну позицію й розв\'язується за 1–3 ходи', () => {
  for (const line of lines) {
    const task = parsePuzzle(line);
    const own = task.solution.filter((_, i) => i % 2 === 0);
    expect(own.length, task.id).toBeLessThanOrEqual(3);
    // Дошка надсилає ходи саме в такому записі, тож він має збігатися з розв'язком.
    const chess = new Chess(task.fen);
    expect(task.solution.map((move) => play(chess, move).lan), task.id).toEqual(task.solution);
    own.forEach((_, i) =>
      expect(judge(task, own.slice(0, i + 1)), task.id).toBe(i === own.length - 1 ? 'solved' : 'continue'),
    );
  }
}, 60_000);
