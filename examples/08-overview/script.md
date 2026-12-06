# Overview script: the examples in this repository

Stage 2 of the overview prompt in the playbook's section 8. Target length: 4 minutes at about 120 words a minute. Every number below comes from the file named in the third column, as committed. If you run `evidence/collect.mjs` again, the timings in levels 4 and 5 change slightly, because the traced run uses real timers.

| Narration | On screen | Data |
|---|---|---|
| **Opening.** This repository holds the worked examples for a playbook of visual specs. They all study one program: jobq, a job queue with three workers. | One line: "jobq: one job queue, seen nine ways." A small drawing of jobs entering a queue and three worker bays. | — |
| **Level 1, the map.** The examples are 24 code files and 2,440 lines. We counted them with a script, by directory. | The city: one building per file, height by line count, nine districts. | inventory.json |
| The tallest building is the simulator page, at 436 lines. The game is next, at 331. | The two tallest buildings labelled. | inventory.json |
| The tallest are not the most important. The core of jobq is five files and 331 lines, about one seventh of the total. | The core district lit, the rest dimmed. | inventory.json |
| Two of those files, `reducer.ts` and `types.ts`, are each imported by five other files, more than any other file. So what does one job do inside them? | Arrows into `reducer.ts` and `types.ts`, labelled 5. | dependencies.json |
| **Level 2, the life of one job.** A job passes through four phases: `submit`, `reduce`, `perform`, and the handler. | Four labelled pills with the real function names. | operation.json |
| We submitted one job, `thumb-1`, and recorded every function it entered. That was 78 calls in three files. | The route lights `runtime.ts`, then `reducer.ts`, then `handler.ts`. | operation.json |
| The first stop is `Runtime.dispatch`, at `runtime.ts` line 45. It gives each event to `reduce` and carries out what comes back. | Card: path, lines 45 to 54, the real code, call count 8. | operation.json |
| `reduce` is at `reducer.ts` line 18. It ran 8 times, once per event. | Card: path, line 18, the real signature, call count 8. | operation.json |
| Most calls stay inside `runtime.ts`: 51 of 78. Only 9 cross into `reducer.ts`, and 3 into `handler.ts`. | Arcs between buildings, labelled 51, 9 and 3. | calls.json |
| The calls that cross into `reducer.ts` all pass the same few types. Which types? | The arc into `reducer.ts` pulses. | calls.json |
| **Level 3, the building blocks.** We counted how many files name each exported type. | Ranked bars: `Config` 9, `State` 8, `Event` 8, `Effect` 6, `Job` 5. | abstractions.json |
| `Config` is the settings: pool size, queue limit, attempts, backoff and timeout. It appears in 9 files. | The real definition of `Config`, `types.ts` lines 29 to 35. | abstractions.json |
| `State` is everything the queue remembers. `Event` is something that happened. `Effect` is an instruction to the outside world. Next, a real job, one event at a time. | The bars for `State`, `Event` and `Effect` highlighted in turn. | abstractions.json |
| **Level 4, one real run.** The handler's randomness was seeded with seed 7, the first seed from 1 to 10 whose run includes a retry. | The run's 8 events listed down the left. | operation.json |
| At 0 milliseconds `thumb-1` is submitted and starts on worker 0. | Step 1 highlighted; the branch `submitted/queued` and its source line; the raw debug line. | decision.txt |
| At 501 milliseconds a tick finds it still running. The branch `tick/timeout` cancels it. | Step 2 highlighted, with `reducer.ts` line 65. | decision.txt |
| At 651 it starts again as attempt 2. At 903 a result arrives for attempt 1. It says ok. The reducer ignores it. | Steps 3 and 4; the branch `finished/stale`. | decision.txt |
| The loop repeats: attempt 2 times out at 1,152 and restarts at 1,453. Attempt 3 succeeds at 1,638. Why throw away a good result? | Steps 5 to 8, the loop marked. | decision.txt |
| **Level 5, one deep decision.** At 501 milliseconds the reducer had two choices: fail the job, or back off and retry. | A decision tree: timeout, then fail now or back off. | decision.json |
| Attempt 1 was below the limit of 3, so it chose backoff. Its own estimate for the retry was 651 milliseconds. The retry started at 651. | The chosen branch lit; estimate beside actual. | decision.json |
| What it could not know: attempt 1 would have finished, successfully, at 903. Waiting would have finished the job 735 milliseconds sooner. | The ignored result beside the final success at 1,638. | decision.json |
| The timeout is a guess about a hang. Here the guess was wrong, and the debug output shows it. | The raw debug output, unedited. | decision.txt |

## Pronunciation list

- jobq: "job queue"
- `reducer.ts`: "reducer dot T S"
- `thumb-1`: "thumb one"
- `tick/timeout`: "tick timeout"
- `finished/stale`: "finished stale"
