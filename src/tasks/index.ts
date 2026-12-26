import { arithmetic } from './arithmetic';
import { toFeedKind, type FeedKind } from './task';

/** Усі види задачок у порядку показу на старті. */
export const kinds: readonly FeedKind[] = [toFeedKind(arithmetic)];
