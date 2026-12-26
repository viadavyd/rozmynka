import { createButton } from './dom';
import { pick } from './random';
import type { FeedKind, PreparedTask, Random } from './tasks/task';

/** Скільки видно позначку правильної відповіді. */
export const CORRECT_MARK_MS = 600;

export function renderFeed(
  root: HTMLElement,
  kinds: readonly FeedKind[],
  random: Random,
  onExit: () => void,
): void {
  const prepare = (): PreparedTask => pick(random, kinds).prepare(random);

  let upcoming: PreparedTask | undefined;
  let prepareTimer: ReturnType<typeof setTimeout> | undefined;
  let advanceTimer: ReturnType<typeof setTimeout> | undefined;

  const stopTimers = (): void => {
    clearTimeout(prepareTimer);
    clearTimeout(advanceTimer);
  };

  const screen = document.createElement('main');
  screen.className = 'feed';

  const skip = createButton('Пропустити', 'quiet', () => showNext());
  const exit = createButton('Вийти', 'quiet', () => {
    stopTimers();
    onExit();
  });
  const bar = document.createElement('header');
  bar.append(exit, skip);

  const host = document.createElement('section');
  host.className = 'task';

  const feedback = document.createElement('div');
  feedback.setAttribute('role', 'status');

  const showNext = (): void => {
    stopTimers();
    const task = upcoming ?? prepare();
    upcoming = undefined;

    feedback.className = 'feedback';
    feedback.replaceChildren();
    skip.hidden = false;
    host.removeAttribute('inert');

    let answered = false;
    task.render(host, (correct) => {
      if (answered) return;
      answered = true;
      host.setAttribute('inert', '');
      if (correct) showCorrect();
      else showWrong(task);
    });

    // Спершу даємо намалювати поточну задачку, потім готуємо наступну.
    prepareTimer = setTimeout(() => {
      upcoming = prepare();
    });
  };

  const showCorrect = (): void => {
    feedback.className = 'feedback feedback-correct';
    feedback.textContent = '✓ Правильно';
    advanceTimer = setTimeout(showNext, CORRECT_MARK_MS);
  };

  const showWrong = (task: PreparedTask): void => {
    const caption = document.createElement('p');
    caption.textContent = 'Правильна відповідь';
    const correct = document.createElement('div');
    correct.className = 'correct-answer';
    correct.append(task.renderCorrect());
    const next = createButton('Далі', 'primary', showNext);

    skip.hidden = true;
    feedback.className = 'feedback feedback-wrong';
    feedback.replaceChildren(caption, correct, next);
    next.focus();
  };

  screen.append(bar, host, feedback);
  root.replaceChildren(screen);
  showNext();
}
