// Runs jobq for real on a fixed workload and records every event.
//   JOBQ_RECORD=recordings/run-1.jsonl node scripts/record-run.ts
// Writes the recording, and <recording>.final.json with the live final state.

import { writeFileSync } from 'node:fs';
import { defaultConfig } from '../src/config.ts';
import { renderThumbnail } from '../src/handler.ts';
import { Runtime } from '../src/runtime.ts';

const recordPath = process.env.JOBQ_RECORD;
const rt = new Runtime(defaultConfig, renderThumbnail, {
  recordPath,
  onNotify: (n) => console.log(`${String(rt.now()).padStart(5)}ms  ${n.job.padEnd(10)} ${n.outcome}`),
});

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

// Two clients submit steadily; a third submits one burst that overfills the queue.
const steady = async (client: string, count: number, gapMs: number) => {
  for (let i = 1; i <= count; i++) {
    rt.submit(`${client}-${i}`, client);
    await sleep(gapMs);
  }
};
const burst = async (client: string, count: number, afterMs: number) => {
  await sleep(afterMs);
  for (let i = 1; i <= count; i++) rt.submit(`${client}-${i}`, client);
};

await Promise.all([steady('web', 14, 140), steady('mobile', 10, 210), burst('batch', 10, 900)]);
await rt.idle();
rt.close();

if (recordPath) {
  writeFileSync(recordPath.replace(/\.jsonl$/, '.final.json'), JSON.stringify(rt.state, null, 2) + '\n');
  console.log(`recorded to ${recordPath}`);
}
