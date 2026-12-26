import { pick } from './random';
import type { FeedKind, Random } from './tasks/task';

/**
 * Нечастий вид займає восьму частину стрічки. Двічі поспіль він не йде,
 * тому після звичайного виду випадає з імовірністю 1/7: (1/7) / (1 + 1/7) = 1/8.
 */
const OCCASIONAL_CHANCE = 1 / 7;

export function chooseKind(
  random: Random,
  kinds: readonly FeedKind[],
  previous: FeedKind | undefined,
): FeedKind {
  const occasional = kinds.filter((kind) => kind.occasional);
  const regular = kinds.filter((kind) => !kind.occasional);
  if (occasional.length === 0 || regular.length === 0) return pick(random, kinds);
  if (previous?.occasional) return pick(random, regular);
  return pick(random, random() < OCCASIONAL_CHANCE ? occasional : regular);
}
