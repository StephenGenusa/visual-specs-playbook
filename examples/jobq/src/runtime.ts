// The imperative shell around the reducer. It owns the clock, the timers and
// the worker handlers, feeds every event to reduce(), and carries out the
// effects that come back.

import { writeFileSync } from 'node:fs';
import { initialState, reduce } from './reducer.ts';
import type { ClientId, Config, Effect, Event, JobId, State } from './types.ts';

export type Handler = (job: JobId, attempt: number, signal: AbortSignal) => Promise<void>;
export type Outcome = Extract<Effect, { type: 'notify' }>;

export interface RuntimeOptions {
  // Path of a JSON Lines file. When set, every event passed to the reducer is
  // recorded. Off by default; the record-run script turns it on with
  // JOBQ_RECORD=<path>.
  recordPath?: string;
  onNotify?: (outcome: Outcome) => void;
}

export class Runtime {
  state: State;
  private readonly t0 = performance.now();
  private readonly running = new Map<string, AbortController>();
  private readonly timers = new Set<ReturnType<typeof setTimeout>>();
  private readonly recording: string[] = [];
  private seq = 0;
  private readonly handler: Handler;
  private readonly opts: RuntimeOptions;

  constructor(config: Config, handler: Handler, opts: RuntimeOptions = {}) {
    this.handler = handler;
    this.opts = opts;
    this.state = initialState(config, 0);
    if (opts.recordPath) this.recording.push(JSON.stringify({ kind: 'header', config }));
  }

  now(): number {
    return Math.round(performance.now() - this.t0);
  }

  submit(job: JobId, client: ClientId): void {
    this.dispatch({ type: 'submitted', at: this.now(), job, client });
  }

  dispatch(event: Event): void {
    if (this.opts.recordPath) {
      // Buffered in memory and written by close(), so recording adds no I/O
      // to the event path.
      this.recording.push(JSON.stringify({ seq: ++this.seq, ts: Date.now(), event }));
    }
    const { state, effects } = reduce(this.state, event);
    this.state = state;
    for (const effect of effects) this.perform(effect);
  }

  private perform(effect: Effect): void {
    switch (effect.type) {
      case 'start':
        return this.startWorker(effect.job, effect.attempt);
      case 'cancel':
        this.running.get(key(effect.job, effect.attempt))?.abort();
        return;
      case 'wakeAt':
        return this.wakeAt(effect.at);
      case 'notify':
        this.opts.onNotify?.(effect);
        return;
    }
  }

  private startWorker(job: JobId, attempt: number): void {
    const ctrl = new AbortController();
    this.running.set(key(job, attempt), ctrl);
    this.handler(job, attempt, ctrl.signal).then(
      () => this.complete(job, attempt, true),
      (err: Error) => this.complete(job, attempt, false, err.message),
    );
  }

  private complete(job: JobId, attempt: number, ok: boolean, error?: string): void {
    this.running.delete(key(job, attempt));
    this.dispatch(ok
      ? { type: 'finished', at: this.now(), job, attempt, ok }
      : { type: 'finished', at: this.now(), job, attempt, ok, error });
  }

  private wakeAt(at: number): void {
    const timer = setTimeout(() => {
      this.timers.delete(timer);
      this.dispatch({ type: 'tick', at: this.now() });
    }, Math.max(0, at - this.now()));
    this.timers.add(timer);
  }

  // Resolves once every job has reached a final state and nothing is running.
  async idle(pollMs = 25): Promise<void> {
    const busy = () => this.running.size > 0 ||
      Object.values(this.state.jobs).some((j) => j.status === 'queued' || j.status === 'running' || j.status === 'backoff');
    while (busy()) await new Promise((r) => setTimeout(r, pollMs));
  }

  close(): void {
    for (const t of this.timers) clearTimeout(t);
    this.timers.clear();
    if (this.opts.recordPath) writeFileSync(this.opts.recordPath, this.recording.join('\n') + '\n');
  }
}

function key(job: JobId, attempt: number): string {
  return `${job}#${attempt}`;
}
