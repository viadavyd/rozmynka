import { arithmetic } from './arithmetic';
import { createMorseKinds } from './morse';
import { createPlayer } from './morse-player';
import { sudoku } from './sudoku';
import { toFeedKind, type FeedKind } from './task';

/** Усі види задачок у порядку показу на старті. */
export const kinds: readonly FeedKind[] = [
  toFeedKind(arithmetic),
  ...createMorseKinds(createPlayer()).map(toFeedKind),
  toFeedKind(sudoku),
];
