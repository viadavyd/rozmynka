import { renderFeed } from './feed';
import { renderStartScreen } from './start-screen';
import type { FeedKind, Random } from './tasks/task';

export function startApp(root: HTMLElement, kinds: readonly FeedKind[], random: Random): void {
  const selected = new Set(kinds.map((kind) => kind.id));

  const showStart = (): void => renderStartScreen(root, kinds, selected, showFeed);
  const showFeed = (): void =>
    renderFeed(root, kinds.filter((kind) => selected.has(kind.id)), random, showStart);

  showStart();
}
