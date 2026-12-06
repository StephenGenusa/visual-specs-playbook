// A simulated world for the reducer: a virtual clock, randomized clients and
// randomized worker behavior. Given a seed it produces the exact sequence of
// events the reducer received, so any run can be repeated.
// No Node APIs, so the simulator page can bundle it too.

import { initialState, reduce } from '../src/reducer.ts';
import type { Config, Effect, Event, State } from '../src/types.ts';

export interface WorldOptions {
  clients: number;          // concurrent clients submitting jobs
  jobsPerClient: number;
  config: Config;
  failRate: number;         // chance an attempt throws
  hangRate: number;         // chance an attempt ignores cancel and finishes very late
  horizonMs: number;        // submissions happen in [0, horizonMs)
}

export const defaultWorld: WorldOptions = {
  clients: 8,
  jobsPerClient: 6,
  config: { workers: 3, maxQueue: 6, maxAttempts: 3, backoffMs: 150, timeoutMs: 500 },
  failRate: 0.2,
  hangRate: 0.08,
  horizonMs: 3000,
};

export interface Run {
  seed: number;
  options: WorldOptions;
  events: Event[];          // in the order the reducer received them
  waits: number[];          // ms each attempt spent queued before it started
}

export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface Pending { at: number; order: number; event: Event }

export function generateRun(seed: number, options: WorldOptions = defaultWorld): Run {
  const rand = mulberry32(seed);
  const pending: Pending[] = [];
  let order = 0;
  const schedule = (event: Event) => pending.push({ at: event.at, order: order++, event });

  for (let c = 1; c <= options.clients; c++) {
    for (let j = 1; j <= options.jobsPerClient; j++) {
      const at = Math.floor(rand() * options.horizonMs);
      schedule({ type: 'submitted', at, job: `c${c}-j${j}`, client: `c${c}` });
    }
  }

  let state: State = initialState(options.config, 0);
  const events: Event[] = [];
  const waits: number[] = [];
  const queuedSince = new Map<string, number>();

  const perform = (effect: Effect, now: number) => {
    if (effect.type === 'start') {
      waits.push(now - (queuedSince.get(effect.job) ?? now));
      const roll = rand();
      const base = { type: 'finished' as const, job: effect.job, attempt: effect.attempt };
      if (roll < options.hangRate) {
        schedule({ ...base, at: now + options.config.timeoutMs + 50 + Math.floor(rand() * 800), ok: true });
      } else {
        // Up to 40 ms of delivery jitter, so results can arrive out of order.
        const at = now + 20 + Math.floor(rand() * 300) + Math.floor(rand() * 40);
        schedule(roll < options.hangRate + options.failRate ? { ...base, at, ok: false, error: 'decode error' } : { ...base, at, ok: true });
      }
    } else if (effect.type === 'wakeAt') {
      // Timers fire on time or a few milliseconds late, never early.
      schedule({ type: 'tick', at: effect.at + Math.floor(rand() * 5) });
    }
    // 'cancel' is advisory: a hung attempt keeps going and reports late.
    // 'notify' has no effect on the world.
  };

  while (pending.length > 0) {
    pending.sort((a, b) => a.at - b.at || a.order - b.order);
    const { event } = pending.shift() as Pending;
    events.push(event);
    const before = state;
    const result = reduce(state, event);
    state = result.state;
    // A job joins the queue when it is submitted and each time a retry is due,
    // and both bump its attempt number.
    for (const job of Object.values(state.jobs)) {
      if (before.jobs[job.id]?.attempt !== job.attempt) queuedSince.set(job.id, state.now);
    }
    for (const effect of result.effects) perform(effect, state.now);
  }
  return { seed, options, events, waits };
}

// ---- Checks -------------------------------------------------------------

export interface Violation { rule: string; detail: string; step: number }

// What the checks track while replaying, beyond the reducer's own state.
export interface Tally {
  notified: Map<string, number>;
  live: Set<string>;        // attempts started and neither finished nor cancelled
  executing: Set<string>;   // attempts started and not finished, cancelled or not
  started: Set<string>;     // every attempt ever started
  peakExecuting: number;
}

export function newTally(): Tally {
  return { notified: new Map(), live: new Set(), executing: new Set(), started: new Set(), peakExecuting: 0 };
}

// Rules that must hold after every single event.
export function checkStep(state: State, tally: Tally, event: Event, effects: Effect[], step: number): Violation | null {
  if (event.type === 'finished' && !tally.started.has(`${event.job}#${event.attempt}`)) {
    // Only reachable when shrinking drops events: a worker cannot report an
    // attempt that was never started.
    return { rule: 'impossible sequence', detail: `result for unstarted ${event.job}#${event.attempt}`, step };
  }
  if (event.type === 'finished') {
    tally.live.delete(`${event.job}#${event.attempt}`);
    tally.executing.delete(`${event.job}#${event.attempt}`);
  }
  for (const e of effects) {
    const k = e.type === 'start' || e.type === 'cancel' ? `${e.job}#${e.attempt}` : '';
    if (e.type === 'start') { tally.live.add(k); tally.executing.add(k); tally.started.add(k); }
    if (e.type === 'cancel') tally.live.delete(k);
    if (e.type === 'notify') {
      const n = (tally.notified.get(e.job) ?? 0) + 1;
      tally.notified.set(e.job, n);
      if (n > 1) return { rule: 'processed twice', detail: `${e.job} notified ${n} times`, step };
    }
  }
  tally.peakExecuting = Math.max(tally.peakExecuting, tally.executing.size);

  // The pool is measured in the world, not in the reducer's slot table: the
  // number of attempts that are running and that nobody has cancelled.
  if (tally.live.size > state.config.workers) {
    return { rule: 'worker pool exceeded', detail: `${tally.live.size} live attempts: ${[...tally.live].join(' ')}`, step };
  }
  const held = state.slots.filter((s): s is string => s !== null);
  if (new Set(held).size !== held.length) return { rule: 'processed twice', detail: `a job holds two workers: ${held.join(',')}`, step };
  for (const job of Object.values(state.jobs)) {
    if ((job.status === 'running') !== (job.worker !== null && state.slots[job.worker] === job.id)) {
      return { rule: 'slot bookkeeping', detail: `${job.id} is ${job.status} with worker ${job.worker}`, step };
    }
    if (job.attempt > state.config.maxAttempts) return { rule: 'too many attempts', detail: `${job.id} attempt ${job.attempt}`, step };
  }
  return null;
}

// Replays events through the reducer and returns the first broken rule.
export function check(options: WorldOptions, events: Event[], tally: Tally = newTally()): Violation | null {
  let state = initialState(options.config, 0);
  for (let i = 0; i < events.length; i++) {
    const r = reduce(state, events[i]);
    state = r.state;
    const v = checkStep(state, tally, events[i], r.effects, i);
    if (v) return v;
  }
  const stuck = Object.values(state.jobs).filter((j) => !['succeeded', 'failed', 'rejected'].includes(j.status));
  if (stuck.length > 0) return { rule: 'item never finished', detail: stuck.map((j) => `${j.id}:${j.status}`).join(' '), step: events.length };
  return null;
}

// Shortest failing sequence for a per-step rule. Drops whole jobs first (a
// job's submission together with all its results), then single events, and
// keeps a removal only if the same rule still breaks and the sequence is
// still one production could produce. ("item never finished" is not shrunk,
// because dropping events trivially leaves items unfinished.)
export function shrink(options: WorldOptions, events: Event[], rule: string): Event[] {
  let current = events;
  const attempt = (candidate: Event[]): boolean => {
    const v = check(options, candidate);
    if (!v || v.rule !== rule) return false;
    current = candidate.slice(0, v.step + 1);
    return true;
  };
  let changed = true;
  while (changed) {
    changed = false;
    const jobs = [...new Set(current.flatMap((e) => (e.type === 'tick' ? [] : [e.job])))];
    for (const job of jobs) {
      if (attempt(current.filter((e) => e.type === 'tick' || e.job !== job))) changed = true;
    }
    for (let i = current.length - 1; i >= 0; i--) {
      if (attempt(current.slice(0, i).concat(current.slice(i + 1)))) changed = true;
    }
  }
  return current;
}
