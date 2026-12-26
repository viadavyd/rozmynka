/** Повертає число від 0 включно до 1 не включно, як Math.random. */
export type Random = () => number;

/** Контракт виду задачок. Стрічка працює лише через нього й не знає подробиць видів. */
export interface TaskKind<Task, Answer> {
  readonly id: string;
  readonly title: string;
  generate(random: Random): Task;
  /** Малює задачку в host і викликає submit, коли відповідь готова. */
  render(task: Task, host: HTMLElement, submit: (answer: Answer) => void): void;
  isCorrect(task: Task, answer: Answer): boolean;
  /** Правильна відповідь для показу після хибної. */
  renderCorrect(task: Task): Node;
}

/** Згенерована задачка, з якої назовні видно лише те, що потрібно стрічці. */
export interface PreparedTask {
  render(host: HTMLElement, onResult: (correct: boolean) => void): void;
  renderCorrect(): Node;
}

/** Вид задачок без типів задачки й відповіді, щоб різні види жили в одному списку. */
export interface FeedKind {
  readonly id: string;
  readonly title: string;
  prepare(random: Random): PreparedTask;
}

export function toFeedKind<Task, Answer>(kind: TaskKind<Task, Answer>): FeedKind {
  return {
    id: kind.id,
    title: kind.title,
    prepare(random) {
      const task = kind.generate(random);
      return {
        render: (host, onResult) =>
          kind.render(task, host, (answer) => onResult(kind.isCorrect(task, answer))),
        renderCorrect: () => kind.renderCorrect(task),
      };
    },
  };
}
