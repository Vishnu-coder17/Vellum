export interface HistoryStack<T> {
  past: T[];
  present: T;
  future: T[];
}

export const MAX_HISTORY_ENTRIES = 40;

export function createHistory<T>(initial: T): HistoryStack<T> {
  return {
    past: [],
    present: initial,
    future: [],
  };
}

/**
 * Push a new snapshot onto the undo stack, clearing the redo branch
 * and capping past history to MAX_HISTORY_ENTRIES.
 */
export function pushHistory<T>(
  stack: HistoryStack<T>,
  nextPresent: T,
  maxEntries = MAX_HISTORY_ENTRIES,
): HistoryStack<T> {
  if (Object.is(stack.present, nextPresent)) return stack;
  const nextPast = [...stack.past, stack.present];
  const trimmedPast =
    nextPast.length > maxEntries ? nextPast.slice(nextPast.length - maxEntries) : nextPast;
  return {
    past: trimmedPast,
    present: nextPresent,
    future: [],
  };
}

export function undoHistory<T>(stack: HistoryStack<T>): HistoryStack<T> {
  if (stack.past.length === 0) return stack;
  const previous = stack.past[stack.past.length - 1];
  return {
    past: stack.past.slice(0, -1),
    present: previous,
    future: [stack.present, ...stack.future],
  };
}

export function redoHistory<T>(stack: HistoryStack<T>): HistoryStack<T> {
  if (stack.future.length === 0) return stack;
  const next = stack.future[0];
  return {
    past: [...stack.past, stack.present],
    present: next,
    future: stack.future.slice(1),
  };
}
