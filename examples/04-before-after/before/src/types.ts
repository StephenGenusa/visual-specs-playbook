// jobq: a small background-job queue with a fixed pool of workers.
// These types are the contract between the pure reducer and the code that
// carries out its decisions (the runtime).

export type JobId = string;
export type ClientId = string;
export type WorkerSlot = number;

export type JobStatus =
  | 'queued'     // waiting for a free worker
  | 'running'    // a worker is executing it
  | 'succeeded'  // final
  | 'failed'     // final: the handler threw
  | 'rejected';  // final: the queue was full when it was submitted

export interface Job {
  id: JobId;
  client: ClientId;
  status: JobStatus;
  worker: WorkerSlot | null;    // set only while running
  submittedAt: number;
  startedAt: number | null;
  lastError: string | null;
}

export interface Config {
  workers: number;      // size of the worker pool
  maxQueue: number;     // new submissions beyond this are rejected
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
  | { type: 'finished'; at: number; job: JobId; ok: boolean; error?: string };

export type Effect =
  | { type: 'start'; job: JobId; worker: WorkerSlot }
  | { type: 'notify'; job: JobId; client: ClientId; outcome: 'succeeded' | 'failed' | 'rejected' };

// Names the reducer branch that handled an event, for debugging and the
// simulator's source-line panel.
export type Branch =
  | 'submitted/queued'
  | 'submitted/rejected'
  | 'submitted/duplicate'
  | 'finished/succeeded'
  | 'finished/failed'
  | 'finished/stale';

export interface Result {
  state: State;
  effects: Effect[];
  branch: Branch;
}
