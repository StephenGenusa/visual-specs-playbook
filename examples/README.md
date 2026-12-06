# Examples

The worked examples for the [Visual Specs Playbook](../README.md). Every one studies the same small program, [jobq](jobq/), except section 6, which needs a program that has not been restructured.

| Folder | Playbook section | Contents |
|---|---|---|
| [jobq/](jobq/) | all | The program (`src/`), a recorded run (`recordings/`), the replay test and the load simulation (`test/`, `sim/`), and their reports (`reports/`) |
| [02-outlines/](02-outlines/) | 2 | The component tree for the simulator page |
| [04-before-after/](04-before-after/) | 4 | `pr-1.html`, the diff it explains, and the code before the change (`before/`) |
| [05-simulator/](05-simulator/) | 5, 7 | `simulator.html`, including the layered load view |
| [06-replay/](06-replay/) | 6 | A legacy program (`legacy/exporter.js`), its tracer, a recording, and `replay.html` |
| [08-overview/](08-overview/) | 8 | The evidence script and its data, the narration script, and `overview.html` |
| [09-game/](09-game/) | 9 | `game.html` |
| [tools/](tools/) | | The page build script, the shared stylesheet, and the screenshot scripts |

## Viewing the pages

Each `.html` file is self-contained: it opens straight from disk in any browser, with no server and no network requests. GitHub shows the source of HTML files instead of the page, so clone the repository and open them locally.

Each page is generated from a `.src.html` template next to it. Edit the template, not the generated file.

## Requirements

- Node.js 23.6 or later. jobq is TypeScript run directly by Node, which strips the types; there is nothing to install.
- For screenshots only: Python 3 with Playwright and its Chromium (`pip install playwright`, then `playwright install chromium`).

## Commands

Run from `examples/` unless a step says otherwise.

| What | Command |
|---|---|
| Replay test (section 5) | `cd jobq && npm test` |
| Load simulation, 1,000 seeds, about 15 s (section 7) | `cd jobq && npm run test:load` |
| Record a new real run of jobq | `cd jobq && npm run record` |
| Record a new run of the legacy exporter (section 6) | `node 06-replay/record.js` |
| Measure the overview evidence (section 8) | `node --no-warnings 08-overview/evidence/collect.mjs` |
| Rebuild every page | `node tools/build.mjs` |
| Rebuild every page and recapture every screenshot | `bash tools/capture.sh` |

The build script inlines the real `jobq/src/reducer.ts` into each page that runs it, with only its type annotations removed by Node's own `stripTypeScriptTypes`. The pages never contain a second copy of the rules.

Recording a new run, or measuring the evidence again, uses real timers and randomness, so the numbers change. The captions in the playbook describe the data as committed.
