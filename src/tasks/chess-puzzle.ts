import { Chess, type Move } from 'chess.js';
import { pick } from '../random';
import type { Random } from './task';

/** Ходи записано як у UCI: звідки, куди й фігура перетворення, наприклад e2e4 чи e7e8q. */
export interface ChessTask {
  readonly id: string;
  /** Позиція, яку бачить гравець: суперник щойно походив. */
  readonly fen: string;
  readonly opponentMove: string;
  /** Ходи по черзі: гравець, суперник, гравець. Починає й закінчує гравець. */
  readonly solution: readonly string[];
}

/** Рядок «e2e4» chess.js розбирає як текстовий запис партії, це в рази повільніше за поля. */
export const play = (chess: Chess, move: string): Move =>
  chess.move({ from: move.slice(0, 2), to: move.slice(2, 4), promotion: move[4] ?? '' });

/** Рядок добірки має вигляд «id,FEN,ходи», де перший хід робить суперник. */
export function parsePuzzle(line: string): ChessTask {
  const [id, fen, moves] = line.split(',');
  const [opponentMove, ...solution] = moves?.split(' ') ?? [];
  if (!id || !fen || !opponentMove || solution.length % 2 === 0)
    throw new Error(`Неправильний запис пазла: ${line}`);
  const chess = new Chess(fen);
  play(chess, opponentMove);
  return { id, fen: chess.fen(), opponentMove, solution };
}

export const pickPuzzle = (random: Random, lines: readonly string[]): ChessTask =>
  parsePuzzle(pick(random, lines));

export type Verdict = 'solved' | 'wrong' | 'continue';

/** Оцінює всі ходи гравця від початку пазла. */
export function judge({ fen, solution }: ChessTask, moves: readonly string[]): Verdict {
  const chess = new Chess(fen);
  for (const [i, move] of moves.entries()) {
    const expected = move === solution[2 * i];
    play(chess, move);
    // Мат зараховуємо будь-який, навіть якщо в розв'язку записано інший хід.
    if (chess.isCheckmate()) return 'solved';
    if (!expected) return 'wrong';
    const reply = solution[2 * i + 1];
    if (!reply) return 'solved';
    play(chess, reply);
  }
  return 'continue';
}

export interface Correction {
  /** Позиція перед хибним ходом. */
  readonly fen: string;
  /** Правильний хід у цій позиції. */
  readonly move: string;
  /** Розв'язок від цього ходу до кінця, із символами фігур замість літер. */
  readonly line: readonly string[];
}

const figurines: Readonly<Record<string, string>> = { K: '♔', Q: '♕', R: '♖', B: '♗', N: '♘' };

/** Що треба було зіграти замість останнього з ходів гравця. */
export function correct({ fen, solution }: ChessTask, moves: readonly string[]): Correction {
  const start = 2 * (moves.length - 1);
  const chess = new Chess(fen);
  for (const move of solution.slice(0, start)) play(chess, move);
  const before = chess.fen();
  const rest = solution.slice(start);
  const line = rest.map((move) => play(chess, move).san.replace(/[KQRBN]/g, (piece) => figurines[piece]!));
  return { fen: before, move: rest[0]!, line };
}
