import { createKeypad } from '../keypad';
import { pick, randomInt } from '../random';
import type { Random, TaskKind } from './task';

export const operations = ['+', '−', '×', ':'] as const;
export type Operation = (typeof operations)[number];

export interface ArithmeticTask {
  readonly left: number;
  readonly operation: Operation;
  readonly right: number;
  readonly answer: number;
}

/** Дво- й трицифрові числа трапляються однаково часто. */
function twoOrThreeDigits(random: Random): number {
  return random() < 0.5 ? randomInt(random, 10, 99) : randomInt(random, 100, 999);
}

export function generateFor(operation: Operation, random: Random): ArithmeticTask {
  switch (operation) {
    case '+': {
      const left = twoOrThreeDigits(random);
      const right = twoOrThreeDigits(random);
      return { left, operation, right, answer: left + right };
    }
    case '−': {
      const a = twoOrThreeDigits(random);
      const b = twoOrThreeDigits(random);
      const left = Math.max(a, b);
      const right = Math.min(a, b);
      return { left, operation, right, answer: left - right };
    }
    case '×': {
      const left = randomInt(random, 10, 99);
      const right = randomInt(random, 2, 9);
      return { left, operation, right, answer: left * right };
    }
    case ':': {
      const right = randomInt(random, 2, 9);
      const answer = randomInt(random, 2, 99);
      return { left: right * answer, operation, right, answer };
    }
  }
}

export const arithmetic: TaskKind<ArithmeticTask, number> = {
  id: 'arithmetic',
  title: 'Рахунок',

  generate: (random) => generateFor(pick(random, operations), random),

  render(task, host, submit) {
    const view = document.createElement('div');
    view.className = 'arithmetic';

    const example = document.createElement('p');
    example.className = 'example';
    example.textContent = `${task.left} ${task.operation} ${task.right}`;

    const keypad = createKeypad((answer) => {
      view.inert = true;
      submit(answer);
    });
    view.append(example, keypad);
    host.replaceChildren(view);
  },

  isCorrect: (task, answer) => answer === task.answer,

  renderCorrect: (task) => document.createTextNode(String(task.answer)),
};
