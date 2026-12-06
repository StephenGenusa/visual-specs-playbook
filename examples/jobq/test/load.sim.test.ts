// Load simulation: 1,000 randomized runs with 8 concurrent clients, each
// repeatable from its seed. Checks, after each run:
//   1. Every job that entered the system reached a final state.
//   2. The worker pool never exceeded config.workers: at no point were more
//      attempts running than workers, counting every attempt that was started
//      and neither finished nor cancelled.
//   3. No job was processed twice (held two workers, or was notified twice).
//   4. Slot bookkeeping agrees with job status, and no job exceeds maxAttempts.
// Run alone with: node --test test/load.sim.test.ts

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { check, defaultWorld, generateRun, newTally, shrink } from '../sim/world.ts';

const RUNS = Number(process.env.SIM_RUNS ?? 1000);
const FIRST_SEED = Number(process.env.SIM_SEED ?? 1);

test(`${RUNS} randomized runs keep every rule`, () => {
  const failures: string[] = [];
  let worstWait = 0;
  let worstSeed = 0;
  let peakExecuting = 0;
  let peakSeed = 0;
  let events = 0;
  const t0 = performance.now();

  for (let seed = FIRST_SEED; seed < FIRST_SEED + RUNS; seed++) {
    const run = generateRun(seed, defaultWorld);
    events += run.events.length;
    const wait = Math.max(0, ...run.waits);
    if (wait > worstWait) [worstWait, worstSeed] = [wait, seed];
    const tally = newTally();
    const v = check(defaultWorld, run.events, tally);
    if (tally.peakExecuting > peakExecuting) [peakExecuting, peakSeed] = [tally.peakExecuting, seed];
    if (!v) continue;
    const seq = v.rule === 'item never finished' ? run.events : shrink(defaultWorld, run.events, v.rule);
    const shown = check(defaultWorld, seq) ?? v;
    failures.push(`seed ${seed}: ${shown.rule} (${shown.detail}); shortest sequence, ${seq.length} events:\n` +
      seq.map((e) => '  ' + JSON.stringify(e)).join('\n'));
  }

  const ms = Math.round(performance.now() - t0);
  console.log([
    `runs: ${RUNS} (seeds ${FIRST_SEED}..${FIRST_SEED + RUNS - 1}), ${defaultWorld.clients} clients x ${defaultWorld.jobsPerClient} jobs, ${events} events in ${ms} ms`,
    `passed: ${RUNS - failures.length}/${RUNS}`,
    `worst-case wait for a worker: ${worstWait} ms (seed ${worstSeed})`,
    `peak handlers executing, counting cancelled ones that ignored the cancel: ${peakExecuting} (seed ${peakSeed})`,
    ...failures,
  ].join('\n'));
  assert.equal(failures.length, 0, failures.join('\n\n'));
});
