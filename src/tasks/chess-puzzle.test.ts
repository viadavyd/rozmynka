import { describe, expect, test } from 'vitest';
import { seededRandom } from '../test-random';
import { correct, judge, parsePuzzle, pickPuzzle, type ChessTask } from './chess-puzzle';

/** Приклад із сайту бази Lichess: мат за два ходи. */
const LINE = '00sHx,q3k1nr/1pp1nQpp/3p4/1P2p3/4P3/B1PP1b2/B5PP/5K2 b k - 0 17,e8d7 a2e6 d7d8 f7f8';
const mateInTwo = parsePuzzle(LINE);
const position = (fen: string, ...solution: string[]): ChessTask => ({
  id: 'test',
  fen,
  opponentMove: 'a1a1',
  solution,
});

describe('розбір', () => {
  test('перший хід робить суперник, далі ходить гравець', () => {
    expect(mateInTwo.opponentMove).toBe('e8d7');
    expect(mateInTwo.fen).toMatch(/^q5nr\/1ppknQpp\/.* w /);
    expect(mateInTwo.solution).toEqual(['a2e6', 'd7d8', 'f7f8']);
  });

  test.each(['', 'id,8/8/8/8/8/8/8/8 w - - 0 1', LINE.replace(' f7f8', '')])('«%s» відхиляє', (line) => {
    expect(() => parsePuzzle(line)).toThrow('Неправильний запис');
  });

  test('вибір повторюваний за однакової випадковості', () => {
    const lines = [LINE, LINE.replace('00sHx', 'other')];
    const ids = (seed: number) => {
      const random = seededRandom(seed);
      return Array.from({ length: 20 }, () => pickPuzzle(random, lines).id);
    };
    expect(ids(1)).toEqual(ids(1));
    expect(new Set(ids(1)).size).toBe(2);
  });
});

describe('перевірка ходів', () => {
  test('правильна послідовність', () => {
    expect(judge(mateInTwo, [])).toBe('continue');
    expect(judge(mateInTwo, ['a2e6'])).toBe('continue');
    expect(judge(mateInTwo, ['a2e6', 'f7f8'])).toBe('solved');
  });

  test('хибний хід на першому й другому кроці', () => {
    expect(judge(mateInTwo, ['f7f8'])).toBe('wrong');
    expect(judge(mateInTwo, ['a2e6', 'f7e8'])).not.toBe('continue');
    expect(judge(mateInTwo, ['a2e6', 'h2h3'])).toBe('wrong');
  });

  test('інший мат теж правильний', () => {
    const task = position('6k1/5ppp/8/8/8/8/8/RR4K1 w - - 0 1', 'a1a8');
    expect(judge(task, ['a1a8'])).toBe('solved');
    expect(judge(task, ['b1b8'])).toBe('solved');
    expect(judge(task, ['a1a7'])).toBe('wrong');
  });

  test('перетворення має бути в ту саму фігуру', () => {
    const task = position('8/P6k/8/8/8/8/8/K7 w - - 0 1', 'a7a8q');
    expect(judge(task, ['a7a8q'])).toBe('solved');
    expect(judge(task, ['a7a8n'])).toBe('wrong');
  });

  test('рокіровка й взяття на проході', () => {
    expect(judge(position('4k3/8/8/8/8/8/8/4K2R w K - 0 1', 'e1g1'), ['e1g1'])).toBe('solved');
    expect(judge(position('4k3/8/8/3pP3/8/8/8/4K3 w - d6 0 1', 'e5d6'), ['e5d6'])).toBe('solved');
  });
});

describe('правильна відповідь', () => {
  test('після першого хибного ходу показує весь розв\'язок', () => {
    expect(correct(mateInTwo, ['h2h3'])).toEqual({
      fen: mateInTwo.fen,
      move: 'a2e6',
      line: ['♗e6+', '♔d8', '♕f8#'],
    });
  });

  test('після другого хибного ходу показує позицію перед ним', () => {
    const { fen, move, line } = correct(mateInTwo, ['a2e6', 'h2h3']);
    expect(fen).toMatch(/^q2k2nr\/1pp1nQpp\/3pB3\/.* w /);
    expect(move).toBe('f7f8');
    expect(line).toEqual(['♕f8#']);
  });
});
