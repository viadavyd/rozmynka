/** Повертає число від 0 включно до 1 не включно, як Math.random. */
export type Random = () => number;

export type Stop = () => void;

/** Контракт виду задачок. Стрічка працює лише через нього й не знає подробиць видів. */
export interface TaskKind<Task, Answer> {
  readonly id: string;
  readonly title: string;
  /** Випадає рідше за інші й ніколи двічі поспіль. */
  readonly occasional?: boolean;
  generate(random: Random): Task;
  /** Викликається під час дотику до «Старт», наприклад щоб дозволити звук. */
  prepareOnTap?(): void;
  /**
   * Малює задачку в host і викликає submit, коли відповідь готова.
   * У host може лишатися екран попередньої задачки: його можна замінити або використати знову.
   * Повертає функцію зупинки, якщо задачці є що зупиняти після відповіді, пропуску чи виходу.
   */
  render(task: Task, host: HTMLElement, submit: (answer: Answer) => void): Stop | void;
  isCorrect(task: Task, answer: Answer): boolean;
  /** Правильна відповідь для показу після хибної answer. */
  renderCorrect(task: Task, answer: Answer): Node;
}

/** Згенерована задачка, з якої назовні видно лише те, що потрібно стрічці. */
export interface PreparedTask {
  render(host: HTMLElement, onResult: (correct: boolean) => void): Stop | void;
  /** Викликати лише після відповіді. */
  renderCorrect(): Node;
}

/** Вид задачок без типів задачки й відповіді, щоб різні види жили в одному списку. */
export interface FeedKind {
  readonly id: string;
  readonly title: string;
  /** Випадає рідше за інші й ніколи двічі поспіль. */
  readonly occasional?: boolean;
  prepareOnTap?(): void;
  prepare(random: Random): PreparedTask;
}

export function toFeedKind<Task, Answer>(kind: TaskKind<Task, Answer>): FeedKind {
  return {
    id: kind.id,
    title: kind.title,
    occasional: kind.occasional ?? false,
    prepareOnTap: () => kind.prepareOnTap?.(),
    prepare(random) {
      const task = kind.generate(random);
      let given: Answer | undefined;
      return {
        render: (host, onResult) =>
          kind.render(task, host, (answer) => {
            given = answer;
            onResult(kind.isCorrect(task, answer));
          }),
        renderCorrect: () => kind.renderCorrect(task, given!),
      };
    },
  };
}
