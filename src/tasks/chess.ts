import { Chess, SQUARES, type Color, type PieceSymbol, type Square } from 'chess.js';
import { createButton } from '../dom';
import { correct, judge, pickPuzzle, play, type ChessTask } from './chess-puzzle';
import puzzles from './chess-puzzles.txt?raw';
import type { TaskKind } from './task';

/** Пауза перед ходом суперника, щоб було видно власний хід. */
export const REPLY_MS = 400;

const lines = puzzles.trim().split('\n');

/** Малюнки вбудовано в код, тож вони не потребують мережі. */
const images = import.meta.glob<string>('./chess-pieces/*.svg', {
  eager: true,
  query: '?inline',
  import: 'default',
});
const imageOf = (color: Color, type: PieceSymbol): string =>
  `url("${images[`./chess-pieces/${color}${type.toUpperCase()}.svg`]}")`;

const pieceNames: Readonly<Record<PieceSymbol, string>> = {
  k: 'король',
  q: 'ферзь',
  r: 'тура',
  b: 'слон',
  n: 'кінь',
  p: 'пішак',
};
const promotions = ['q', 'r', 'b', 'n'] as const;

interface Marks {
  /** Хід, який треба підсвітити. */
  readonly move: string;
  readonly selected?: Square | undefined;
  readonly targets?: ReadonlySet<Square>;
}

interface Board {
  readonly element: HTMLElement;
  draw(chess: Chess, marks: Marks): void;
}

/** Дошка, повернута стороною гравця донизу. */
function createBoard(player: Color, onTap: (square: Square) => void): Board {
  const element = document.createElement('div');
  element.className = 'chessboard';
  const squares = player === 'w' ? SQUARES : [...SQUARES].reverse();
  const cells = squares.map((square, i) => {
    const cell = createButton('', 'square', () => onTap(square));
    cell.classList.toggle('dark', (i + Math.floor(i / 8)) % 2 === 1);
    if (i % 8 === 0) cell.dataset.rank = square[1]!;
    if (i >= 56) cell.dataset.file = square[0]!;
    return cell;
  });
  element.append(...cells);

  return {
    element,
    draw(chess, { move, selected, targets }) {
      const inCheck = chess.inCheck();
      squares.forEach((square, i) => {
        const cell = cells[i]!;
        const piece = chess.get(square);
        const name = piece ? `${pieceNames[piece.type]}, ${piece.color === 'w' ? 'білі' : 'чорні'}` : 'порожньо';
        cell.setAttribute('aria-label', `${square}: ${name}`);
        cell.setAttribute('aria-pressed', String(square === selected));
        cell.style.backgroundImage = piece ? imageOf(piece.color, piece.type) : '';
        cell.classList.toggle('moved', move.slice(0, 2) === square || move.slice(2, 4) === square);
        cell.classList.toggle('target', targets?.has(square) ?? false);
        cell.classList.toggle('occupied', piece !== undefined);
        cell.classList.toggle('check', inCheck && piece?.type === 'k' && piece.color === chess.turn());
      });
    },
  };
}

export const chess: TaskKind<ChessTask, readonly string[]> = {
  id: 'chess',
  title: 'Шахові пазли',

  generate: (random) => pickPuzzle(random, lines),

  render(task, host, submit) {
    const position = new Chess(task.fen);
    const player = position.turn();
    const moves: string[] = [];
    let lastMove = task.opponentMove;
    let selected: Square | undefined;
    let replyTimer: ReturnType<typeof setTimeout> | undefined;

    const view = document.createElement('div');
    view.className = 'chess';
    const caption = document.createElement('p');
    caption.className = 'caption';
    caption.textContent = player === 'w' ? 'Хід білих' : 'Хід чорних';
    const picker = document.createElement('div');
    picker.className = 'promotion';

    const legalMoves = () => (selected ? position.moves({ square: selected, verbose: true }) : []);

    const update = (): void => {
      picker.replaceChildren();
      board.draw(position, {
        move: lastMove,
        selected,
        targets: new Set(legalMoves().map((move) => move.to)),
      });
    };

    const makeMove = (move: string): void => {
      moves.push(move);
      play(position, move);
      lastMove = move;
      selected = undefined;
      view.inert = true;
      update();

      if (judge(task, moves) !== 'continue') {
        submit(moves);
        return;
      }
      replyTimer = setTimeout(() => {
        lastMove = task.solution[2 * moves.length - 1]!;
        play(position, lastMove);
        view.inert = false;
        update();
      }, REPLY_MS);
    };

    const askPromotion = (from: Square, to: Square): void => {
      picker.replaceChildren(
        ...promotions.map((type) => {
          const button = createButton('', 'key', () => makeMove(from + to + type));
          button.setAttribute('aria-label', `Перетворити: ${pieceNames[type]}`);
          button.style.backgroundImage = imageOf(player, type);
          return button;
        }),
      );
    };

    const tap = (square: Square): void => {
      const move = legalMoves().find(({ to }) => to === square);
      if (move) {
        if (move.isPromotion()) askPromotion(move.from, move.to);
        else makeMove(move.lan);
        return;
      }
      const own = position.get(square)?.color === player;
      selected = own && square !== selected ? square : undefined;
      update();
    };

    const board = createBoard(player, tap);
    update();
    view.append(caption, board.element, picker);
    host.replaceChildren(view);
    return () => clearTimeout(replyTimer);
  },

  isCorrect: (task, moves) => judge(task, moves) === 'solved',

  renderCorrect(task, moves) {
    const { fen, move, line } = correct(task, moves);
    const position = new Chess(fen);
    const board = createBoard(position.turn(), () => undefined);
    board.element.inert = true;
    board.draw(position, { move });
    const text = document.createElement('p');
    text.className = 'solution';
    text.textContent = line.join(' ');
    const view = document.createElement('div');
    view.className = 'chess';
    view.append(board.element, text);
    return view;
  },
};
