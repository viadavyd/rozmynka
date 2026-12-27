import { createButton } from '../dom';
import { randomInt } from '../random';
import type { Random, TaskKind } from './task';

export const SIZE = 3;
export const CELLS = SIZE * SIZE;
export const MIN_LENGTH = 4;
export const MAX_LENGTH = 6;

/** Пауза перед показом, щоб око встигло перейти на поле. */
export const LEAD_IN_MS = 700;
/** Скільки світиться одна клітинка. */
export const LIT_MS = 450;
/** Пауза між клітинками. */
export const GAP_MS = 200;

/** Номери клітинок у порядку показу, без повторів. */
export type Sequence = readonly number[];

export function generateSequence(random: Random): Sequence {
  const free = Array.from({ length: CELLS }, (_, cell) => cell);
  const length = randomInt(random, MIN_LENGTH, MAX_LENGTH);
  return Array.from({ length }, () => free.splice(randomInt(random, 0, free.length - 1), 1)[0]!);
}

const cellName = (cell: number): string =>
  `Рядок ${Math.floor(cell / SIZE) + 1}, стовпчик ${(cell % SIZE) + 1}`;

function createBoard(cells: readonly HTMLElement[]): HTMLElement {
  const board = document.createElement('div');
  board.className = 'memory-board';
  board.append(...cells);
  return board;
}

/** Поле з номерами в правильному порядку. Помилка завжди остання у відповіді. */
function renderOrder(sequence: Sequence, answer: Sequence): HTMLElement {
  const mistake = answer.at(-1);
  return createBoard(
    Array.from({ length: CELLS }, (_, cell) => {
      const order = sequence.indexOf(cell) + 1;
      const element = document.createElement('div');
      element.className = 'memory-cell';
      element.classList.toggle('lit', order > 0);
      element.classList.toggle('mistake', cell === mistake);
      element.textContent = order ? String(order) : '';
      return element;
    }),
  );
}

export const memory: TaskKind<Sequence, Sequence> = {
  id: 'memory',
  title: "Запам'ятай послідовність",

  generate: generateSequence,

  render(sequence, host, submit) {
    const tapped: number[] = [];

    const caption = document.createElement('p');
    caption.className = 'caption';
    caption.textContent = "Запам'ятай порядок";

    const cells = Array.from({ length: CELLS }, (_, cell) => {
      const button = createButton('', 'memory-cell', () => tap(cell));
      button.setAttribute('aria-label', cellName(cell));
      return button;
    });
    const board = createBoard(cells);
    board.inert = true;

    const tap = (cell: number): void => {
      // Подвійний дотик до вже натиснутої клітинки не є помилкою. inert перевіряємо й тут: jsdom його не враховує.
      if (board.inert || tapped.includes(cell)) return;
      tapped.push(cell);
      cells[cell]!.classList.add('lit');
      const wrong = sequence[tapped.length - 1] !== cell;
      if (!wrong && tapped.length < sequence.length) return;
      board.inert = true;
      submit(tapped);
    };

    let timer: ReturnType<typeof setTimeout>;
    const show = (step: number): void => {
      const cell = cells[sequence[step]!]!;
      cell.classList.add('lit');
      timer = setTimeout(() => {
        cell.classList.remove('lit');
        if (step + 1 < sequence.length) {
          timer = setTimeout(() => show(step + 1), GAP_MS);
          return;
        }
        caption.textContent = 'Повтори порядок';
        board.inert = false;
      }, LIT_MS);
    };
    timer = setTimeout(() => show(0), LEAD_IN_MS);

    const view = document.createElement('div');
    view.className = 'memory';
    view.append(caption, board);
    host.replaceChildren(view);
    return () => clearTimeout(timer);
  },

  isCorrect: (sequence, answer) =>
    answer.length === sequence.length && answer.every((cell, i) => cell === sequence[i]),

  renderCorrect: renderOrder,
};
