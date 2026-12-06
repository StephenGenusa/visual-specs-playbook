// The job handler used for the example runs: a stand-in for rendering a
// thumbnail. It takes real time, fails some of the time, and sometimes hangs
// in a library call that ignores cancellation, as real handlers do.

import type { Handler } from './runtime.ts';

export const renderThumbnail: Handler = (_job, _attempt, signal) =>
  new Promise((resolve, reject) => {
    const roll = Math.random();
    if (roll < 0.08) {
      // Hangs past the timeout and ignores the abort signal.
      setTimeout(resolve, 900);
      return;
    }
    const ms = 60 + Math.floor(Math.random() * 180);
    const timer = setTimeout(() => (roll < 0.28 ? reject(new Error('decode error')) : resolve()), ms);
    signal.addEventListener('abort', () => {
      clearTimeout(timer);
      reject(new Error('cancelled'));
    });
  });
