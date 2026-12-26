import { chooseKind } from './choose-kind';
import { createButton } from './dom';
import type { FeedKind, PreparedTask, Random, Stop } from './tasks/task';
import { fitToVisibleArea } from './viewport';

/** Скільки видно позначку правильної відповіді. */
export const CORRECT_MARK_MS = 600;

export function renderFeed(
  root: HTMLElement,
  kinds: readonly FeedKind[],
  random: Random,
  onExit: () => void,
): void {
  let lastKind: FeedKind | undefined;
  const prepare = (): PreparedTask => {
    lastKind = chooseKind(random, kinds, lastKind);
    return lastKind.prepare(random);
  };

  let upcoming: PreparedTask | undefined;
  let prepareTimer: ReturnType<typeof setTimeout> | undefined;
  let advanceTimer: ReturnType<typeof setTimeout> | undefined;
  let stopTask: Stop | void;

  const stopCurrent = (): void => {
    clearTimeout(prepareTimer);
    clearTimeout(advanceTimer);
    stopTask?.();
    stopTask = undefined;
  };

  const screen = document.createElement('main');
  screen.className = 'feed';

  const skip = createButton('Пропустити', 'quiet', () => showNext());
  const exit = createButton('Вийти', 'quiet', () => {
    stopCurrent();
    stopFitting();
    onExit();
  });
  const bar = document.createElement('header');
  bar.append(exit, skip);

  const host = document.createElement('section');
  host.className = 'task';

  const feedback = document.createElement('div');
  feedback.setAttribute('role', 'status');

  const showNext = (): void => {
    stopCurrent();
    const task = upcoming ?? prepare();
    upcoming = undefined;

    feedback.className = 'feedback';
    feedback.replaceChildren();
    skip.hidden = false;

    let answered = false;
    stopTask = task.render(host, (correct) => {
      if (answered) return;
      answered = true;
      stopTask?.();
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
  const stopFitting = fitToVisibleArea(screen);
  for (const kind of kinds) kind.prepareOnTap?.();
  showNext();
}
