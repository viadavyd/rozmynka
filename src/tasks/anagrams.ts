import { pick, randomInt } from '../random';
import { createTextAnswer } from '../text-answer';
import english from './anagram-words-en.txt?raw';
import ukrainian from './anagram-words-uk.txt?raw';
import type { Random, TaskKind } from './task';

export interface AnagramTask {
  /** Літери в показаному порядку. */
  readonly letters: string;
  /** Слова з цих літер. Перше задумане, решта теж правильні. */
  readonly words: readonly string[];
}

/** Рядок словника: задумане слово, а після «/» інші слова з тих самих літер. */
const parse = (source: string): readonly (readonly string[])[] =>
  source.trim().split('\n').map((line) => line.split('/'));

export const dictionaries = { uk: parse(ukrainian), en: parse(english) };

function shuffle(random: Random, text: string): string {
  const letters = [...text];
  for (let i = letters.length - 1; i > 0; i--) {
    const j = randomInt(random, 0, i);
    [letters[i], letters[j]] = [letters[j]!, letters[i]!];
  }
  return letters.join('');
}

export function generateAnagram(
  dictionary: readonly (readonly string[])[],
  random: Random,
): AnagramTask {
  const words = pick(random, dictionary);
  for (;;) {
    const letters = shuffle(random, words[0]!);
    if (!words.includes(letters)) return { letters, words };
  }
}

export const isCorrectAnagram = (task: AnagramTask, answer: string): boolean =>
  task.words.includes(answer.trim().toLowerCase());

interface Shown {
  readonly task: AnagramTask;
  readonly caption: string;
  readonly lang: string;
  readonly submit: (answer: string) => void;
}

/** Один екран на обидві мови, що зберігається між задачками разом із полем відповіді. */
function createView() {
  let shown: Shown | undefined;

  const root = document.createElement('div');
  root.className = 'anagram';
  const caption = document.createElement('p');
  caption.className = 'caption';
  const tiles = document.createElement('p');
  tiles.className = 'letters';
  const answer = createTextAnswer((text) => shown?.submit(text));
  root.append(caption, tiles, answer.form);

  return (host: HTMLElement, next: Shown): void => {
    shown = next;
    caption.textContent = next.caption;
    tiles.lang = next.lang;
    tiles.replaceChildren(
      ...[...next.task.letters].map((letter) => {
        const tile = document.createElement('span');
        tile.textContent = letter.toUpperCase();
        return tile;
      }),
    );
    if (root.parentElement !== host) host.replaceChildren(root);
    answer.reset(next.lang);
  };
}

/** Українські й англійські анаграми зі спільним екраном. */
export function createAnagramKinds(): TaskKind<AnagramTask, string>[] {
  let show: ReturnType<typeof createView> | undefined;

  const kind = (
    lang: keyof typeof dictionaries,
    title: string,
    caption: string,
  ): TaskKind<AnagramTask, string> => ({
    id: `anagrams-${lang}`,
    title,
    generate: (random) => generateAnagram(dictionaries[lang], random),
    render(task, host, submit) {
      show ??= createView();
      show(host, { task, caption, lang, submit });
    },
    isCorrect: isCorrectAnagram,
    renderCorrect: (task) => document.createTextNode(task.words[0]!.toUpperCase()),
  });

  return [
    kind('uk', 'Анаграми українські', 'Українське слово'),
    kind('en', 'Анаграми англійські', 'Англійське слово'),
  ];
}
