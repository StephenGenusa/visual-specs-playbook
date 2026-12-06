// jobq: a small background-job queue with a fixed pool of workers.
// These types are the contract between the pure reducer and the code that
// carries out its decisions (the runtime).

export type JobId = string;
export type ClientId = string;
export type WorkerSlot = number;

export type JobStatus =
  | 'queued'     // waiting for a free worker
  | 'running'    // a worker is executing it
  | 'backoff'    // failed or timed out; waiting until retryAt to queue again
  | 'succeeded'  // final
  | 'failed'     // final: out of attempts
  | 'rejected';  // final: the queue was full when it was submitted

export interface Job {
  id: JobId;
  client: ClientId;
  status: JobStatus;
  attempt: number;              // 1-based number of the current attempt
  worker: WorkerSlot | null;    // set only while running
  submittedAt: number;
  startedAt: number | null;     // start of the current attempt
  retryAt: number | null;       // set only while in backoff
  lastError: string | null;
}

export interface Config {
  workers: number;      // size of the worker pool
  maxQueue: number;     // new submissions beyond this are rejected
  maxAttempts: number;  // attempts per job, including the first
  backoffMs: number;    // delay before attempt 2; doubles after each failure
  timeoutMs: number;    // a running attempt older than this is cancelled
}

export interface State {
  now: number;
  config: Config;
  jobs: Record<JobId, Job>;
  queue: JobId[];               // FIFO of queued jobs
  slots: (JobId | null)[];      // one entry per worker; null means free
}

export type Event =
  | { type: 'submitted'; at: number; job: JobId; client: ClientId }
  | { type: 'finished'; at: number; job: JobId; attempt: number; ok: boolean; error?: string }
  | { type: 'tick'; at: number };

export type Effect =
  | { type: 'start'; job: JobId; attempt: number; worker: WorkerSlot }
  | { type: 'cancel'; job: JobId; attempt: number; worker: WorkerSlot }
  | { type: 'wakeAt'; at: number }
  | { type: 'notify'; job: JobId; client: ClientId; outcome: 'succeeded' | 'failed' | 'rejected' };

// Names the reducer branch that handled an event, for debugging and the
// simulator's source-line panel.
export type Branch =
  | 'submitted/queued'
  | 'submitted/rejected'
  | 'submitted/duplicate'
  | 'finished/succeeded'
  | 'finished/retry'
  | 'finished/failed'
  | 'finished/stale'
  | 'tick/timeout'
  | 'tick/retry-due'
  | 'tick/idle';

export interface Result {
  state: State;
  effects: Effect[];
  branch: Branch;
}
