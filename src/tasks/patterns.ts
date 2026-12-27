import { createKeypad } from '../keypad';
import { pick, randomInt } from '../random';
import type { Random, TaskKind } from './task';

/** Скільки чисел ряду видно. У двох рядах впереміш це по три на кожен. */
export const SHOWN = 6;

export const rules = ['step', 'ratio', 'growing', 'mixed', 'sum'] as const;
export type Rule = (typeof rules)[number];

export interface PatternTask {
  readonly shown: readonly number[];
  readonly answer: number;
  /** Правило словами, для показу після хибної відповіді. */
  readonly explanation: string;
}

const signed = (step: number): string => (step < 0 ? `−${-step}` : `+${step}`);
const either = (random: Random): boolean => random() < 0.5;

/** Ряд зі сталим кроком. Спадний починається досить високо, щоб не дійти до від'ємних. */
function evenSteps(random: Random, step: number, length: number): number[] {
  const lowest = randomInt(random, 1, 20);
  const start = step > 0 ? lowest : lowest - step * (length - 1);
  return Array.from({ length }, (_, i) => start + step * i);
}

const signedStep = (random: Random, min: number, max: number): number =>
  randomInt(random, min, max) * (either(random) ? 1 : -1);

/** Числа ряду разом із відповіддю та пояснення. */
function build(rule: Rule, random: Random): { numbers: number[]; explanation: string } {
  const length = SHOWN + 1;
  switch (rule) {
    case 'step': {
      const step = signedStep(random, 3, 15);
      return { numbers: evenSteps(random, step, length), explanation: `Щоразу ${signed(step)}` };
    }
    case 'ratio': {
      const factor = randomInt(random, 2, 3);
      const lowest = randomInt(random, 1, factor === 2 ? 9 : 5);
      const numbers = Array.from({ length }, (_, i) => lowest * factor ** i);
      return either(random)
        ? { numbers, explanation: `Щоразу × ${factor}` }
        : { numbers: numbers.reverse(), explanation: `Щоразу : ${factor}` };
    }
    case 'growing': {
      const first = randomInt(random, 1, 6);
      const growth = randomInt(random, 1, 3);
      const numbers = [randomInt(random, 1, 20)];
      for (let i = 0; i < SHOWN; i++) numbers.push(numbers[i]! + first + growth * i);
      const steps = [0, 1, 2].map((i) => signed(first + growth * i)).join(', ');
      return { numbers, explanation: `Крок зростає: ${steps}…` };
    }
    case 'mixed': {
      const steps = [signedStep(random, 1, 9), signedStep(random, 1, 9)] as const;
      const rows = steps.map((step) => evenSteps(random, step, SHOWN / 2 + 1));
      const numbers = Array.from({ length }, (_, i) => rows[i % 2]![Math.floor(i / 2)]!);
      return { numbers, explanation: `Два ряди впереміш: ${signed(steps[0])} і ${signed(steps[1])}` };
    }
    case 'sum': {
      const numbers = [randomInt(random, 1, 9), randomInt(random, 1, 9)];
      while (numbers.length < length) numbers.push(numbers.at(-2)! + numbers.at(-1)!);
      return { numbers, explanation: 'Сума двох попередніх' };
    }
  }
}

/** Усі продовження показаних чисел, які дають правила застосунку. */
export function continuations(shown: readonly number[]): Set<number> {
  const at = (fromEnd: number): number => shown[shown.length - fromEnd]!;
  const every = (from: number, fits: (i: number) => boolean): boolean =>
    shown.every((_, i) => i < from || fits(i));
  const found = new Set<number>();

  // Сталі другі різниці: крок сталий або змінюється рівномірно.
  const bend = shown[2]! - 2 * shown[1]! + shown[0]!;
  if (every(2, (i) => shown[i]! - 2 * shown[i - 1]! + shown[i - 2]! === bend))
    found.add(2 * at(1) - at(2) + bend);
  if (every(1, (i) => shown[i]! * shown[0]! === shown[i - 1]! * shown[1]!))
    found.add((at(1) * shown[1]!) / shown[0]!);
  if (every(4, (i) => shown[i]! - shown[i - 2]! === shown[i - 2]! - shown[i - 4]!))
    found.add(2 * at(2) - at(4));
  if (every(2, (i) => shown[i]! === shown[i - 1]! + shown[i - 2]!)) found.add(at(1) + at(2));
  return found;
}

export function generateFor(rule: Rule, random: Random): PatternTask {
  for (;;) {
    const { numbers, explanation } = build(rule, random);
    const shown = numbers.slice(0, SHOWN);
    if (continuations(shown).size === 1) return { shown, answer: numbers[SHOWN]!, explanation };
  }
}

export const patterns: TaskKind<PatternTask, number> = {
  id: 'patterns',
  title: 'Закономірності',

  generate: (random) => generateFor(pick(random, rules), random),

  render({ shown }, host, submit) {
    const view = document.createElement('div');
    view.className = 'arithmetic';

    const row = document.createElement('p');
    row.className = 'pattern';
    row.append(
      ...[...shown.map(String), '?'].flatMap((text, i) => {
        const number = document.createElement('span');
        number.textContent = i < shown.length ? `${text},` : text;
        // Пробіл між числами дає рядку місце для переносу.
        return i === 0 ? [number] : [' ', number];
      }),
    );

    const keypad = createKeypad((answer) => {
      view.inert = true;
      submit(answer);
    });
    view.append(row, keypad);
    host.replaceChildren(view);
  },

  isCorrect: (task, answer) => answer === task.answer,

  renderCorrect({ answer, explanation }) {
    const number = document.createElement('div');
    number.textContent = String(answer);
    const rule = document.createElement('p');
    rule.className = 'rule';
    rule.textContent = explanation;
    const view = document.createDocumentFragment();
    view.append(number, rule);
    return view;
  },
};
