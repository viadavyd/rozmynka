export function renderStartScreen(root: HTMLElement): void {
  const screen = document.createElement('main');
  screen.className = 'start';

  const title = document.createElement('h1');
  title.textContent = 'Rozmynka';

  const intro = document.createElement('p');
  intro.textContent = 'Стрічка коротких задачок для щоденної розминки мозку.';

  const status = document.createElement('p');
  status.className = 'start-status';
  status.textContent = 'Задачок ще немає.';

  screen.append(title, intro, status);
  root.replaceChildren(screen);
}
