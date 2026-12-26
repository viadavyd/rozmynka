import { createButton } from '../dom';
import { pick } from '../random';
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
 * Один екран на обидві абетки. Поле не перестворюється між задачками,
 * бо інакше клавіатура телефона щоразу ховалася б.
 */
function createView(player: Player) {
  let quiet = false;
  let shown: Shown | undefined;
  let submitted: string | undefined;

  const root = document.createElement('div');
  root.className = 'morse';
  const caption = document.createElement('p');
  caption.className = 'caption';
  const signal = document.createElement('div');
  signal.className = 'signal';

  const input = document.createElement('input');
  input.type = 'text';
  input.autocomplete = 'off';
  input.autocapitalize = 'off';
  input.spellcheck = false;
  input.enterKeyHint = 'go';
  input.setAttribute('autocorrect', 'off');
  input.setAttribute('aria-label', 'Твоя відповідь');

  const confirm = createButton('OK', 'key-confirm', () => undefined);
  confirm.type = 'submit';
  confirm.setAttribute('aria-label', 'Підтвердити');

  const form = document.createElement('form');
  form.append(input, confirm);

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

  const updateConfirm = (): void => {
    confirm.disabled = input.value.trim() === '';
  };

  input.addEventListener('input', () => {
    // Після відповіді поле лише показує введене. readOnly сховав би клавіатуру.
    if (submitted !== undefined) input.value = submitted;
    updateConfirm();
  });
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    if (submitted !== undefined || input.value.trim() === '') return;
    submitted = input.value;
    root.classList.add('answered');
    shown?.submit(submitted);
  });

  root.append(caption, signal, form, toggle);

  return (host: HTMLElement, next: Shown): void => {
    shown = next;
    submitted = undefined;
    root.classList.remove('answered');
    caption.textContent = next.caption;
    input.lang = next.lang;
    input.value = '';
    updateConfirm();
    if (root.parentElement !== host) host.replaceChildren(root);
    input.focus({ preventScroll: true });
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
