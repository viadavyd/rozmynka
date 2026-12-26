import { createButton } from '../dom';
import { CELLS, columnOf, generatePuzzle, related, rowOf, SIZE, type Grid, type Puzzle } from './sudoku-grid';
import type { TaskKind } from './task';

const cellLabel = (cell: number, digit: number): string =>
  `Рядок ${rowOf(cell) + 1}, стовпчик ${columnOf(cell) + 1}: ${digit || 'порожньо'}`;

function renderSolution({ givens, solution }: Puzzle, answer: Grid): HTMLElement {
  const board = document.createElement('div');
  board.className = 'board';
  solution.forEach((digit, cell) => {
    const element = document.createElement('div');
    element.className = 'cell';
    element.classList.toggle('given', givens[cell] !== 0);
    element.classList.toggle('mistake', answer[cell] !== digit);
    element.textContent = String(digit);
    board.append(element);
  });
  return board;
}

export const sudoku: TaskKind<Puzzle, Grid> = {
  id: 'sudoku',
  title: 'Міні-судоку',
  occasional: true,

  generate: generatePuzzle,

  render({ givens }, host, submit) {
    const digits = [...givens];
    let selected = givens.indexOf(0);

    const view = document.createElement('div');
    view.className = 'sudoku';

    const cells = givens.map((given, cell) => {
      const button = createButton('', given ? 'cell given' : 'cell', () => {
        selected = cell;
        update();
      });
      return button;
    });
    const board = document.createElement('div');
    board.className = 'board';
    board.append(...cells);

    const update = (): void => {
      cells.forEach((button, cell) => {
        const digit = digits[cell]!;
        button.textContent = digit ? String(digit) : '';
        button.setAttribute('aria-label', cellLabel(cell, digit));
        button.setAttribute('aria-pressed', String(cell === selected));
        button.classList.toggle('related', cell !== selected && related(cell, selected));
      });
    };

    const enter = (digit: number): void => {
      if (givens[selected] !== 0) return;
      digits[selected] = digit;
      update();
      if (digits.includes(0)) return;
      view.inert = true;
      submit(digits);
    };

    const keys = Array.from({ length: SIZE }, (_, i) =>
      createButton(String(i + 1), 'key', () => enter(i + 1)),
    );
    const erase = createButton('⌫', 'key erase', () => enter(0));
    erase.setAttribute('aria-label', 'Стерти');
    const keypad = document.createElement('div');
    keypad.className = 'digits';
    keypad.append(...keys, erase);

    update();
    view.append(board, keypad);
    host.replaceChildren(view);
  },

  // Розв'язок єдиний, тож досить порівняти з ним.
  isCorrect: ({ solution }, answer) =>
    answer.length === CELLS && answer.every((digit, cell) => digit === solution[cell]),

  renderCorrect: renderSolution,
};
