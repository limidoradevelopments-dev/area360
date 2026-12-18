/**
 * ─── sight ───
 *
 * What an IntersectionObserver was told, read whole. ITS CALLBACK IS GIVEN A
 * BATCH, oldest first, not one entry: a page that jumps while its main thread
 * is busy hands over "not seen" and "seen" together, and code that read only
 * the first never started what it was watching for (2026-12-04: the closing
 * portrait in 3 loads of 8; forced, the promise's paragraphs never came in).
 * So a watcher of one element never takes `([entry])`; it says which of the
 * two it means.
 */

/** A one-shot's question: has it been on the screen at any time since it was
 *  last told? */
export function wasSeen(entries: readonly IntersectionObserverEntry[]): boolean {
  return entries.some((entry) => entry.isIntersecting);
}

/** A state's question (a loop that parks off the screen): is it there now?
 *  The last entry is the latest. */
export function isSeen(entries: readonly IntersectionObserverEntry[]): boolean {
  return entries[entries.length - 1].isIntersecting;
}
