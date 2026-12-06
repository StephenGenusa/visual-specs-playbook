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
        id: event.job, client: event.client, status: 'queued', attempt: 1,
        worker: null, submittedAt: s.now, startedAt: null, retryAt: null, lastError: null,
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
      // A result for an attempt we no longer wait for: it timed out and was
      // retried, or the job already ended. Ignore it.
      if (!job || job.status !== 'running' || job.attempt !== event.attempt) {
        return { state, effects: [], branch: 'finished/stale' };
      }
      releaseWorker(s, job);
      if (event.ok) {
        job.status = 'succeeded';
        return assignWorkers(s, [{ type: 'notify', job: job.id, client: job.client, outcome: 'succeeded' }], 'finished/succeeded');
      }
      const effects: Effect[] = [];
      const branch = failAttempt(s, job, event.error ?? 'error', effects) ? 'finished/retry' : 'finished/failed';
      return assignWorkers(s, effects, branch);
    }

    case 'tick': {
      const effects: Effect[] = [];
      let branch: Branch = 'tick/idle';
      for (const job of Object.values(s.jobs)) {
        if (job.status === 'running' && job.startedAt !== null && s.now - job.startedAt >= s.config.timeoutMs) {
          effects.push({ type: 'cancel', job: job.id, attempt: job.attempt, worker: job.worker as number });
          releaseWorker(s, job);
          failAttempt(s, job, 'timeout', effects);
          branch = 'tick/timeout';
        }
      }
      for (const job of Object.values(s.jobs)) {
        if (job.status === 'backoff' && job.retryAt !== null && job.retryAt <= s.now) {
          job.status = 'queued';
          job.attempt += 1;
          job.retryAt = null;
          s.queue.push(job.id); // retries are not subject to maxQueue
          if (branch === 'tick/idle') branch = 'tick/retry-due';
        }
      }
      return assignWorkers(s, effects, branch);
    }
  }
}

// Moves a job that just failed or timed out into backoff, or to failed when
// it has no attempts left. Returns true if it will be retried.
function failAttempt(s: State, job: Job, error: string, effects: Effect[]): boolean {
  job.lastError = error;
  job.startedAt = null;
  if (job.attempt < s.config.maxAttempts) {
    job.status = 'backoff';
    job.retryAt = s.now + s.config.backoffMs * 2 ** (job.attempt - 1);
    effects.push({ type: 'wakeAt', at: job.retryAt });
    return true;
  }
  job.status = 'failed';
  effects.push({ type: 'notify', job: job.id, client: job.client, outcome: 'failed' });
  return false;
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
    effects.push({ type: 'start', job: job.id, attempt: job.attempt, worker: w });
    effects.push({ type: 'wakeAt', at: s.now + s.config.timeoutMs });
  }
  return { state: s, effects, branch };
}
