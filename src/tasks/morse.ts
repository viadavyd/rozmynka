import { createButton } from '../dom';
import { pick } from '../random';
import { createTextAnswer } from '../text-answer';
import { encode, latin, ukrainian, type Alphabet, type Code } from './morse-code';
import type { Player } from './morse-player';
import type { Random, TaskKind } from './task';

export interface MorseTask {
  readonly text: string;
  readonly code: Code;
}

export function generateMorse(alphabet: Alphabet, random: Random): MorseTask {
  const text = pick(random, random() < 0.5 ? [...alphabet.codes.keys()] : alphabet.words);
  const code = encode(alphabet, text);
  if (code === undefined) throw new Error(`Немає коду для «${text}»`);
  return { text, code };
}

/** Порівнюємо коди, а не літери: Г і Ґ звучать однаково, тож правильні обидві. */
export function isCorrectMorse(alphabet: Alphabet, task: MorseTask, answer: string): boolean {
  return encode(alphabet, answer.trim().toLowerCase()) === task.code;
}

function renderCode(code: Code): HTMLElement {
  const element = document.createElement('p');
  element.className = 'code';
  for (const letter of code.split(' ')) {
    const group = document.createElement('span');
    group.textContent = letter.replaceAll('.', '•').replaceAll('-', '−');
    element.append(group, ' ');
  }
  return element;
}

interface Shown {
  readonly task: MorseTask;
  readonly caption: string;
  readonly lang: string;
  readonly submit: (answer: string) => void;
}

/**
 * Один екран на обидві абетки, що зберігається між задачками разом із полем відповіді.
 */
function createView(player: Player) {
  let quiet = false;
  let shown: Shown | undefined;

  const root = document.createElement('div');
  root.className = 'morse';
  const caption = document.createElement('p');
  caption.className = 'caption';
  const signal = document.createElement('div');
  signal.className = 'signal';

  const answer = createTextAnswer((text) => {
    root.classList.add('answered');
    shown?.submit(text);
  });

  const replay = createButton('Повторити', 'replay', () => {
    if (shown) player.play(shown.task.code);
  });
  const toggle = createButton('', 'quiet', () => {
    quiet = !quiet;
    showSignal();
  });

  const showSignal = (): void => {
    if (!shown) return;
    toggle.textContent = quiet ? 'Увімкнути звук' : 'Тихий режим';
    signal.replaceChildren(quiet ? renderCode(shown.task.code) : replay);
    if (quiet) player.stop();
    else player.play(shown.task.code);
  };

  root.append(caption, signal, answer.form, toggle);

  return (host: HTMLElement, next: Shown): void => {
    shown = next;
    root.classList.remove('answered');
    caption.textContent = next.caption;
    if (root.parentElement !== host) host.replaceChildren(root);
    answer.reset(next.lang);
    showSignal();
  };
}

/** Українське й латинське Морзе зі спільним екраном, звуком і режимом. */
export function createMorseKinds(player: Player): TaskKind<MorseTask, string>[] {
  let show: ReturnType<typeof createView> | undefined;

  const kind = (
    id: string,
    title: string,
    caption: string,
    lang: string,
    alphabet: Alphabet,
  ): TaskKind<MorseTask, string> => ({
    id,
    title,
    prepareOnTap: () => player.unlock(),
    generate: (random) => generateMorse(alphabet, random),
    render(task, host, submit) {
      show ??= createView(player);
      show(host, { task, caption, lang, submit });
      return () => player.stop();
    },
    isCorrect: (task, answer) => isCorrectMorse(alphabet, task, answer),
    renderCorrect(task) {
      const fragment = document.createDocumentFragment();
      const text = document.createElement('p');
      text.textContent = task.text.toUpperCase();
      fragment.append(text, renderCode(task.code));
      return fragment;
    },
  });

  return [
    kind('morse-uk', 'Морзе українське', 'Українська абетка', 'uk', ukrainian),
    kind('morse-latin', 'Морзе латинське', 'Латинська абетка', 'en', latin),
  ];
}
