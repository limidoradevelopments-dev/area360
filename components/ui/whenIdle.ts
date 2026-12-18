/**
 * ─── whenIdle ───
 *
 * Calls back once the page is idle — at the latest `timeoutMs` later — for
 * code a visitor does not need yet and must not wait on (a section's motion,
 * a scene's context). Returns the undo.
 *
 * Safari has no idle callback: a timer stands in.
 */
export function whenIdle(run: () => void, timeoutMs: number): () => void {
  if (typeof window.requestIdleCallback === "function") {
    const idle = window.requestIdleCallback(run, { timeout: timeoutMs });
    return () => window.cancelIdleCallback(idle);
  }
  const timer = window.setTimeout(run, timeoutMs);
  return () => window.clearTimeout(timer);
}
