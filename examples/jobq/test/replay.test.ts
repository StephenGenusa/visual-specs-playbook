// Replays a recorded run through the reducer and checks that the final state
// matches the state the live run ended with.

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { initialState, reduce } from '../src/reducer.ts';
import type { Event, State } from '../src/types.ts';

export function loadRecording(path: string): { config: State['config']; events: Event[] } {
  const lines = readFileSync(path, 'utf8').trim().split('\n').map((l) => JSON.parse(l));
  const header = lines.shift();
  return { config: header.config, events: lines.map((l) => l.event) };
}

test('replaying run-1 reproduces the live final state', () => {
  const path = new URL('../recordings/run-1.jsonl', import.meta.url).pathname;
  const { config, events } = loadRecording(path);
  let state = initialState(config, 0);
  for (const event of events) state = reduce(state, event).state;
  const live = JSON.parse(readFileSync(path.replace(/\.jsonl$/, '.final.json'), 'utf8'));
  assert.deepEqual(state, live);
});
