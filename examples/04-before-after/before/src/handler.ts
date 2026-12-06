// The job handler used for the example runs: a stand-in for rendering a
// thumbnail. It takes real time and fails some of the time.

import type { Handler } from './runtime.ts';

export const renderThumbnail: Handler = (_job) =>
  new Promise((resolve, reject) => {
    const roll = Math.random();
    const ms = 60 + Math.floor(Math.random() * 180);
    setTimeout(() => (roll < 0.2 ? reject(new Error('decode error')) : resolve()), ms);
  });
