import type { Config } from './types.ts';

export const defaultConfig: Config = {
  workers: 3,
  maxQueue: 6,
  maxAttempts: 3,
  backoffMs: 150,
  timeoutMs: 500,
};
