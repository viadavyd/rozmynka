/**
 * Тримає елемент у видимій частині екрана, коли відкрито клавіатуру телефона.
 * Повертає функцію, що припиняє стеження.
 */
export function fitToVisibleArea(element: HTMLElement): () => void {
  const viewport = window.visualViewport;
  if (!viewport) return () => undefined;

  const fit = (): void => {
    if (viewport.scale !== 1) return;
    element.style.height = `${viewport.height}px`;
    element.style.transform = viewport.offsetTop > 0 ? `translateY(${viewport.offsetTop}px)` : '';
  };

  fit();
  viewport.addEventListener('resize', fit);
  viewport.addEventListener('scroll', fit);
  return () => {
    viewport.removeEventListener('resize', fit);
    viewport.removeEventListener('scroll', fit);
  };
}
