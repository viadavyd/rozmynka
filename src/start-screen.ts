import { createButton } from './dom';
import type { FeedKind } from './tasks/task';

/** Показує вибір видів. Набір selected змінюється разом із галочками. */
export function renderStartScreen(
  root: HTMLElement,
  kinds: readonly FeedKind[],
  selected: Set<string>,
  onStart: () => void,
): void {
  const screen = document.createElement('main');
  screen.className = 'start';

  const title = document.createElement('h1');
  title.textContent = 'Rozmynka';

  const start = createButton('Старт', 'primary', onStart);
  const updateStart = (): void => {
    start.disabled = selected.size === 0;
  };

  const list = document.createElement('fieldset');
  const legend = document.createElement('legend');
  legend.textContent = 'Види задачок';
  list.append(legend);

  for (const kind of kinds) {
    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.checked = selected.has(kind.id);
    checkbox.addEventListener('change', () => {
      if (checkbox.checked) selected.add(kind.id);
      else selected.delete(kind.id);
      updateStart();
    });

    const label = document.createElement('label');
    label.append(checkbox, kind.title);
    list.append(label);
  }

  updateStart();
  screen.append(title, list, start);
  root.replaceChildren(screen);
}
