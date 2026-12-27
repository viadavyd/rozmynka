import { createAnagramKinds } from './anagrams';
import { arithmetic } from './arithmetic';
import { chess } from './chess';
import { memory } from './memory';
import { createMorseKinds } from './morse';
import { createPlayer } from './morse-player';
import { patterns } from './patterns';
import { sudoku } from './sudoku';
import { toFeedKind, type FeedKind } from './task';

/** Усі види задачок у порядку показу на старті. */
export const kinds: readonly FeedKind[] = [
  toFeedKind(arithmetic),
  ...createMorseKinds(createPlayer()).map(toFeedKind),
  toFeedKind(patterns),
  ...createAnagramKinds().map(toFeedKind),
  toFeedKind(memory),
  toFeedKind(chess),
  toFeedKind(sudoku),
];
