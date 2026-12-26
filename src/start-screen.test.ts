// @vitest-environment jsdom
import { expect, test } from 'vitest';
import { renderStartScreen } from './start-screen';

test('стартовий екран показує назву й повідомляє, що задачок ще немає', () => {
  const root = document.createElement('div');
  renderStartScreen(root);

  expect(root.querySelector('h1')?.textContent).toBe('Rozmynka');
  expect(root.textContent).toContain('Задачок ще немає.');
});

test('повторний показ не дублює екран', () => {
  const root = document.createElement('div');
  renderStartScreen(root);
  renderStartScreen(root);

  expect(root.querySelectorAll('main')).toHaveLength(1);
});
