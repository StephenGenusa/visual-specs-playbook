# How each fact was obtained

Command: `node 08-overview/evidence/collect.mjs`, run from `examples/`.

- **Inventory**: every .ts, .js, .mjs, .py, .css and .src.html file under examples/ except 08-overview/ itself; lines counted as newline characters; subsystem taken from the directory.
- **Dependency graph**: regular expressions over `import ... from './x'`, `require('./x')` and the build directives `//@bundle`, `//@json`, `//@text`, `/*@css*/`. tree-sitter is not installed, so this is not a full parse; dynamic imports are not counted.
- **One real operation**: a copy of jobq/ in a temporary directory with an entry hook appended to 17 function signature lines in reducer.ts, runtime.ts and handler.ts (same line numbers); the caller of each call is read from the stack trace. One job submitted through the real Runtime; Math.random seeded with mulberry32(7).
- **Call counts**: from the trace in operation.json: the file of each call's caller and the file of the function entered, counted per pair. Calls arriving from a timer or a promise callback have no traced caller.
- **Core abstractions**: every `export type`, `export interface` and `export class` in jobq/ (04-before-after/before/ is an older copy of the same types and is not counted twice); a file uses one if its name appears as a whole word, excluding the defining file. Top 5 kept, with the definition copied from the file.
- **Deep decision**: the events of the traced operation replayed through reduce(), printing the branch and the job's fields after each event (decision.txt). The estimate is the retryAt the reducer computed; the actual is the time of the tick that queued the retry.
