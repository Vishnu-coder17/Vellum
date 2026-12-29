import assert from 'node:assert/strict';
import test from 'node:test';
import {
  createHistory,
  pushHistory,
  redoHistory,
  undoHistory,
} from './history.ts';

test('pushHistory, undoHistory, and redoHistory manage transitions and clear redo on branch', () => {
  let h = createHistory('v0');
  assert.equal(h.past.length, 0);
  assert.equal(h.present, 'v0');
  assert.equal(h.future.length, 0);

  h = pushHistory(h, 'v1');
  h = pushHistory(h, 'v2');
  assert.deepEqual(h.past, ['v0', 'v1']);
  assert.equal(h.present, 'v2');

  h = undoHistory(h);
  assert.equal(h.present, 'v1');
  assert.deepEqual(h.future, ['v2']);

  h = redoHistory(h);
  assert.equal(h.present, 'v2');
  assert.equal(h.future.length, 0);

  // Branching from an undone state clears redo history
  h = undoHistory(h);
  h = pushHistory(h, 'v1b');
  assert.equal(h.present, 'v1b');
  assert.deepEqual(h.past, ['v0', 'v1']);
  assert.equal(h.future.length, 0);
});

test('pushHistory caps stack length and no-ops on identical reference', () => {
  let h = createHistory(0);
  assert.equal(pushHistory(h, 0), h);

  for (let i = 1; i <= 50; i += 1) {
    h = pushHistory(h, i, 5);
  }
  assert.equal(h.past.length, 5);
  assert.deepEqual(h.past, [45, 46, 47, 48, 49]);
  assert.equal(h.present, 50);

  // Undo past empty returns same state safely
  let empty = createHistory('only');
  assert.equal(undoHistory(empty), empty);
  assert.equal(redoHistory(empty), empty);
});
