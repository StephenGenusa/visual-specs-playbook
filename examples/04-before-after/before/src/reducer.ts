// The whole decision-making logic of jobq, as one pure function:
//   reduce(state, event) -> { state, effects, branch }
// It never touches the network, disk, clock, or randomness. The runtime
// carries out the effects it returns.

import type { Branch, Config, Effect, Event, Job, Result, State } from './types.ts';

export function initialState(config: Config, now = 0): State {
  return {
    now,
    config,
    jobs: {},
    queue: [],
    slots: Array.from({ length: config.workers }, () => null),
  };
}

export function reduce(state: State, event: Event): Result {
  const s: State = structuredClone(state);
  s.now = Math.max(s.now, event.at);

  switch (event.type) {
    case 'submitted': {
      if (s.jobs[event.job]) {
        return { state, effects: [], branch: 'submitted/duplicate' };
      }
      const job: Job = {
        id: event.job, client: event.client, status: 'queued',
        worker: null, submittedAt: s.now, startedAt: null, lastError: null,
      };
      s.jobs[job.id] = job;
      if (s.queue.length >= s.config.maxQueue) {
        job.status = 'rejected';
        return { state: s, effects: [{ type: 'notify', job: job.id, client: job.client, outcome: 'rejected' }], branch: 'submitted/rejected' };
      }
      s.queue.push(job.id);
      return assignWorkers(s, [], 'submitted/queued');
    }

    case 'finished': {
      const job = s.jobs[event.job];
      // A result for a job that is not running. Ignore it.
      if (!job || job.status !== 'running') {
        return { state, effects: [], branch: 'finished/stale' };
      }
      releaseWorker(s, job);
      if (event.ok) {
        job.status = 'succeeded';
        return assignWorkers(s, [{ type: 'notify', job: job.id, client: job.client, outcome: 'succeeded' }], 'finished/succeeded');
      }
      job.status = 'failed';
      job.lastError = event.error ?? 'error';
      return assignWorkers(s, [{ type: 'notify', job: job.id, client: job.client, outcome: 'failed' }], 'finished/failed');
    }
  }
}

function releaseWorker(s: State, job: Job): void {
  if (job.worker !== null) s.slots[job.worker] = null;
  job.worker = null;
}

// Gives every free worker the next queued job, oldest first.
function assignWorkers(s: State, effects: Effect[], branch: Branch): Result {
  for (let w = 0; w < s.slots.length && s.queue.length > 0; w++) {
    if (s.slots[w] !== null) continue;
    const job = s.jobs[s.queue.shift() as string];
    s.slots[w] = job.id;
    job.status = 'running';
    job.worker = w;
    job.startedAt = s.now;
    effects.push({ type: 'start', job: job.id, worker: w });
  }
  return { state: s, effects, branch };
}
