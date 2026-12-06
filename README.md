# Visual Specs Playbook

A reference of prompts that make an AI coding assistant show you what it plans to build, or has built, as pictures and interactive pages in place of long written explanations.

Every format here comes with a worked example, produced by running the section's own prompt against one small example program, [jobq](examples/jobq/). Most examples are drawn inline below; the interactive ones are self-contained HTML pages in [examples/](examples/).

**[Try the interactive examples live](https://stephengenusa.github.io/visual-specs-playbook/)**, in your browser, with nothing to install.

## Contents

- [Who this is for and why it exists](#who-this-is-for-and-why-it-exists)
- [How to use this document](#how-to-use-this-document)
- [The example program](#the-example-program)
- [Pick a format](#pick-a-format)
- [1. Plain-language rewrite](#1-plain-language-rewrite)
- [2. Compact text outlines](#2-compact-text-outlines)
  - [Component tree](#component-tree)
  - [Call stack](#call-stack)
  - [Call stack showing a change](#call-stack-showing-a-change)
  - [File layout](#file-layout)
  - [Types and signatures](#types-and-signatures)
- [3. State and sequence diagrams](#3-state-and-sequence-diagrams)
- [4. Before-and-after page for a code change](#4-before-and-after-page-for-a-code-change)
- [5. Simulator that runs your real code](#5-simulator-that-runs-your-real-code)
- [6. Replay of a recorded run](#6-replay-of-a-recorded-run)
- [7. Load simulation](#7-load-simulation)
- [8. Overview documentation for a repository](#8-overview-documentation-for-a-repository)
  - [How the original video is built](#how-the-original-video-is-built)
  - [What the narration does](#what-the-narration-does)
  - [Prompt](#prompt)
  - [The prompt run on this repository](#the-prompt-run-on-this-repository)
- [9. Playable game for teaching](#9-playable-game-for-teaching)
- [Rules that keep this useful](#rules-that-keep-this-useful)
- [Glossary](#glossary)
- [Sources](#sources)
- [License](#license)

## Who this is for and why it exists

AI coding assistants such as Claude Code, Codex, and Cursor can now write large amounts of working code from a short request. Writing the code is no longer the slow part. The slow part is the person checking that the code does what they wanted, and the usual tools for that are a written specification beforehand and a wall of explanatory text afterwards. Both are slow to read and easy to skim past a mistake in.

The same assistants are good at producing diagrams, interactive web pages, and even narrated videos. Because these are now cheap to make, you can ask for one whenever you need to understand something, look at it, and throw it away. This document collects the formats that work, shows an example of each, and gives a prompt you can paste to get your own.

> you can outsource your thinking<br>
> but you cannot outsource your understanding
>
> — kache (@yacineMTB), in a post that [Andrej Karpathy quoted](https://x.com/deedydas/status/2104399944555872304) as "the quote I've been citing a lot recently"

Karpathy is an AI researcher, formerly at OpenAI and Tesla, whose posts on working with AI assistants are widely followed. The line is the reason for everything in this document: the assistant can do the work, but you still have to understand the result.

## How to use this document

```mermaid
flowchart LR
    A["Find your question in<br/>Pick a format"] --> B["Look at the example<br/>to see what you will get"]
    B --> C["Copy the prompt and fill in<br/>every placeholder"]
    C --> D["Paste it into your assistant,<br/>with your code open"]
```

1. Find your question in the table under "Pick a format" and go to that section.
2. Look at the example to see what you will get.
3. Copy the prompt. Replace every placeholder in `<angle brackets>` with your own details, and delete the brackets.
4. Paste it into your coding assistant, in a session that has your project's code open.

Each prompt is complete and can be used without the others, except where a section says it depends on an earlier one.

> [!NOTE]
> Every example was made by giving the section's prompt to Claude Code, working in this repository, with the placeholders filled in for jobq. Where a first result was wrong or hard to read, it was fixed after looking at it, which is how the prompts are meant to be used. The prompts have not been tested on your project, so expect to adjust them.

Technical terms are explained where they first appear and collected in the Glossary at the end.

## The example program

jobq is a small background-job queue: clients submit jobs, a pool of three workers runs them, failed or hung jobs are retried, and a full queue turns new jobs away. It is about 330 lines of TypeScript, written so that every format in this document has something real to show.

```mermaid
flowchart LR
    subgraph core["examples/jobq: the program"]
        types["src/types.ts<br/>State, Event, Effect"]
        reducer["src/reducer.ts<br/>every decision"]
        runtime["src/runtime.ts<br/>timers and workers"]
    end
    rec["recordings/run-1.jsonl<br/>one real run"]
    world["sim/world.ts<br/>randomized runs"]
    reducer --> runtime
    types --> reducer
    runtime --> rec
    reducer --> world
    rec --> sim["05 simulator"]
    reducer --> sim
    world --> sim
    reducer --> game["09 game"]
    world --> load["07 load test"]
    core -- "PR 1 diff" --> pr["04 before-and-after page"]
```

| Folder | Section | What is in it |
|---|---|---|
| [examples/jobq](examples/jobq/) | all | The program, a recorded run, the replay test and the load simulation |
| [examples/02-outlines](examples/02-outlines/) | 2 | The component tree for the simulator page |
| [examples/04-before-after](examples/04-before-after/) | 4 | The page for pull request 1, its diff, and the code before it |
| [examples/05-simulator](examples/05-simulator/) | 5, 7 | The simulator page, with the layered load view |
| [examples/06-replay](examples/06-replay/) | 6 | A small legacy program, its tracer, a recording and the replay page |
| [examples/08-overview](examples/08-overview/) | 8 | Measured evidence, the script, and the overview page |
| [examples/09-game](examples/09-game/) | 9 | The teaching game |

The `.html` pages run in your browser: [open them live](https://stephengenusa.github.io/visual-specs-playbook/), or clone the repository and open the files directly, with no server and no network. To rebuild them and every screenshot, see [examples/README.md](examples/README.md).

## Pick a format

The formats are ordered from quickest to slowest to produce. Start at the top and move down only when the quicker format doesn't answer your question.

| You need to understand | Ask for | Time to produce | Section |
|---|---|---|---|
| A decision or a change, in words | A plain-language rewrite | Seconds | [1](#1-plain-language-rewrite) |
| The structure of code before it is written | Compact text outlines | Seconds | [2](#2-compact-text-outlines) |
| The states something moves through, or who calls whom | A state or sequence diagram | Seconds | [3](#3-state-and-sequence-diagrams) |
| What one proposed code change does | A before-and-after web page | Minutes | [4](#4-before-and-after-page-for-a-code-change) |
| How a system behaves, one step at a time | A simulator that runs your real code | Hours, with setup | [5](#5-simulator-that-runs-your-real-code) |
| How existing code behaves, when you can't restructure it | A replay of a recorded run | Hours | [6](#6-replay-of-a-recorded-run) |
| Whether work gets stuck or limits are exceeded under load | A load simulation | Hours, after section 5 | [7](#7-load-simulation) |
| A whole codebase, for someone new to it | A narrated overview video or page | Hours | [8](#8-overview-documentation-for-a-repository) |
| An idea you have to teach to others | A small playable game | Hours, after section 5 | [9](#9-playable-game-for-teaching) |

The same formats placed by what they cost and by how much of the real system they show:

```mermaid
quadrantChart
    title Cost against how much real behavior it shows
    x-axis Seconds --> Hours
    y-axis Describes the code --> Runs the code
    quadrant-1 Run the real thing
    quadrant-2 Rare
    quadrant-3 Start here
    quadrant-4 Explain at length
    Plain language: [0.06, 0.06]
    Text outlines: [0.14, 0.16]
    State and sequence diagrams: [0.22, 0.28]
    Before-and-after page: [0.42, 0.34]
    Overview page: [0.78, 0.45]
    Replay: [0.66, 0.6]
    Simulator: [0.74, 0.8]
    Load simulation: [0.84, 0.88]
    Game: [0.93, 0.7]
```

## 1. Plain-language rewrite

**What it is.** The assistant restates its explanation in a strict, simple style of English.

**Use it when** an answer is correct but hard to read: long sentences, jargon, or the same thing called three different names.

**How it works.** ASD-STE100, also called Simplified Technical English, is a writing standard created for aircraft maintenance manuals, where a misread instruction is dangerous and many readers are not native English speakers. It requires short sentences, one instruction per sentence, and one word for each meaning. AI assistants know the standard. The full standard is rigid, so asking for "80%" of it keeps the clarity without the stiffness.

```text
Rewrite your last answer in 80% ASD-STE100.
- One instruction or one fact per sentence.
- Use the same word for the same thing every time.
- Maximum 20 words per sentence, maximum 200 words in total.
- No introduction and no summary.
```

**Example.** An answer to "why does jobq's reducer ignore some finished events?", before and after the prompt. The first version is one 120-word sentence that calls the same thing a "finished event", a "completion" and a "late result". The rewrite uses one word for each.

<table>
<tr><th width="50%">Before</th><th width="50%">After</th></tr>
<tr><td valign="top">

So the reason the reducer ignores that finished event is basically because of the way retries interact with timeouts. When a job's attempt times out we emit a cancel effect, but cancellation is cooperative, so the underlying handler may well keep running and eventually resolve, at which point the runtime will dutifully dispatch a completion for it; if the reducer simply trusted any completion for a running job, that late result from the superseded attempt would be applied to the retry that's currently in flight, which would release the worker slot the retry is actually occupying and allow the pool to be oversubscribed, so the guard compares the attempt numbers and drops anything that doesn't match, treating it as stale.

</td><td valign="top">

The reducer ignores a finished event when its attempt number is not the job's current attempt.

A timeout sends a cancel effect to the runtime. The handler can ignore the cancel and continue. The handler then sends a finished event for the old attempt.

At that time, the job runs a new attempt on a worker. If the reducer accepted the old finished event, it would release that worker. The runtime would then start a different job on the same worker. More jobs would run than there are workers.

The reducer compares `event.attempt` with `job.attempt`. If they are different, the reducer ignores the event.

</td></tr>
</table>

To make this the assistant's normal style, add the text below to your project's instruction file. That is the file the assistant reads at the start of every session, named `CLAUDE.md` for Claude Code and `AGENTS.md` for Codex and several others.

```text
Write all explanations in 80% ASD-STE100: short sentences, one idea per
sentence, one word per meaning. If an explanation covers a flow or a structure
with three or more parts, give a diagram or a call stack in place of prose.
```

## 2. Compact text outlines

**What they are.** Short, indented text outlines that show the structure of code without showing the code itself. There are five kinds below.

**Use them when** you are agreeing a design with the assistant before it writes anything, or when a change is too large to review line by line and you want to see its outline first.

**Why they work.** They take seconds to produce, they display in any chat window or terminal, and a mistake in the design is visible in ten lines instead of being buried in five hundred lines of finished code.

The formats come from a published article about a free add-on for coding assistants called `show-me`, which packages them. The examples below were made by running each prompt against jobq.

> [!TIP]
> If you would rather install it than paste prompts, the command is `npx skills add humanlayer/skills --skill show-me`.

### Component tree

A component is one self-contained piece of a user interface, such as a toolbar or a side panel. A component tree shows which pieces sit inside which, and which piece is responsible for each item of data the screen remembers (its "state").

```text
Before writing any code, show me the component tree for <feature or screen>.
- One line per component, indented by nesting.
- Next to each component, list only the state it owns and the hooks that matter.
- Mark module boundaries.
- Leave out styling, props that are passed straight through, and anything unchanged.
- Add a short comment on any line where ownership of state is changing.
```

**Example:** the tree for the [simulator page](#5-simulator-that-runs-your-real-code), asked for before the page was written. Only `Simulator` owns navigation state, and the board owns nothing but one animation frame, so two parts of the page can never disagree about which step is showing.

```text
Simulator                     state: source, cursor, playing, speed, view   # owns all navigation state
├─ Toolbar                    hooks: none; reads cursor/playing/speed, sends step/play/seek
│  ├─ StepButtons
│  ├─ SpeedSelect             2 to 1000 steps per second
│  └─ ScrubBar
├─ SourcePicker               state: seed (input text only)   # loading a seed replaces Simulator.source
├─ TrackBoard (SVG)           derived from steps[cursor]; owns nothing
│  ├─ StageNode × 7           derived: jobs in that status
│  ├─ Edge × 7                derived: traversal count, active edge
│  └─ Token                   state: animation frame   # the only local state on the board
├─ LayerStack                 derived; shown when view = layers
│  └─ ClientLayer × clients   derived: that client's jobs per stage
├─ WorkerPanel                derived: state.slots, colored by holder
└─ Inspector                  derived from steps[cursor]; owns nothing
   ├─ EventCard
   ├─ StateDiff               before → after, changed fields only
   ├─ SourceLine              branch → line in jobq/src/reducer.ts
   └─ EventLog
── module boundary ─────────────────────────────────────────────
reducer.ts, world.ts          inlined unchanged; the page never re-implements a rule
```

### Call stack

A call stack lists which function runs which other function, in order. It is the quickest way to see the path a single action takes through the code.

```text
Show me the call stack for <operation, e.g. "creating a session">.
- Start at the entry point and indent one level per call.
- Function names only, no arguments and no bodies.
- Include every call that crosses a module, process, or network boundary.
- Mark async hand-offs (queues, events, background workers) with the event name.
- Maximum 25 lines. If it's longer, collapse the least important branches.
```

**Example:** the call stack for "a job whose first attempt hangs and is retried", checked against a [recorded trace](examples/08-overview/data/operation.json) of that operation. Lines starting with `~>` are async hand-offs; the helpers `now` and `key` are collapsed.

```text
Runtime.submit
  Runtime.dispatch
    reduce
      assignWorkers
    Runtime.perform
      Runtime.startWorker
        renderThumbnail             ~> handler promise (settles later)
    Runtime.perform
      Runtime.wakeAt                ~> setTimeout: tick
~> tick (attempt 1 has run 500 ms)
Runtime.dispatch
  reduce
    releaseWorker
    failAttempt
    assignWorkers
  Runtime.perform                   cancel: AbortController.abort
  Runtime.perform
    Runtime.wakeAt                  ~> setTimeout: tick
~> tick (retryAt reached)
Runtime.dispatch
  reduce
    assignWorkers
  Runtime.perform
    Runtime.startWorker
      renderThumbnail               ~> handler promise
```

### Call stack showing a change

The same outline, marked up to show what a proposed change adds or removes. Lines starting with `+` are new and lines starting with `-` are removed, which is the standard notation programmers use for changes. GitHub colors them when the block is marked as `diff`.

```text
Show me what <this change / this plan / pull request #<n>> does to the call
stack for <operation>.
- Print the full call stack once, in diff syntax.
- Prefix added calls with +, removed calls with -, and leave unchanged calls plain.
- Do not show code. Function names only.
- Under the diff, list in one line each any call whose behavior changes but
  whose name does not.
```

**Example:** what [pull request 1](#4-before-and-after-page-for-a-code-change), which adds retries and timeouts, does to the call stack for "a job whose handler throws".

```diff
 Runtime.complete
   Runtime.dispatch
     reduce
       releaseWorker
+      failAttempt
       assignWorkers
-    Runtime.perform                notify: failed
+    Runtime.perform
+      Runtime.wakeAt               ~> setTimeout: tick
+~> tick (retryAt reached)
+Runtime.dispatch
+  reduce
+    assignWorkers
+  Runtime.perform
+    Runtime.startWorker
+      renderThumbnail
```

Calls whose behavior changes but whose name does not:

- `Runtime.complete` now reports which attempt finished.
- `reduce` ignores a finished event from any attempt but the current one.
- `Runtime.startWorker` gives each attempt its own `AbortController`.
- `renderThumbnail` receives the attempt number and an abort signal.

### File layout

A list of the files a piece of work touches, with one line saying what each file is for.

```text
Show me the file layout for <feature or refactor> as a shallow tree.
- One line of responsibility per file, as a trailing comment.
- Mark each file NEW, CHANGED, or unchanged.
- Under each changed file, list the changes as + lines, one per change.
- Include test files.
- Leave out files that are neither changed nor needed to understand the change.
```

**Example:** the file layout of pull request 1.

```text
jobq/
├── src/
│   ├── types.ts        # CHANGED    the contract between reducer and runtime
│   │     + 'backoff' status; Job.attempt and Job.retryAt
│   │     + Config.maxAttempts, backoffMs, timeoutMs
│   │     + tick event; finished events carry their attempt
│   │     + cancel and wakeAt effects
│   ├── reducer.ts      # CHANGED    every decision
│   │     + case 'tick': time out old attempts, queue retries that are due
│   │     + failAttempt(): back off, or fail when out of attempts
│   │     + stale-result guard compares attempt numbers
│   │     + every start also asks to be woken at its timeout
│   ├── runtime.ts      # CHANGED    carries out effects
│   │     + wakeAt(): a timer that dispatches tick
│   │     + cancel aborts that attempt's AbortController
│   ├── config.ts       # CHANGED    + maxAttempts 3, backoffMs 150, timeoutMs 500
│   └── handler.ts      # CHANGED    + honors the abort signal; can still hang
└── test/
    └── replay.test.ts  # unchanged  replays a recording; no test in this PR covers retries
```

### Types and signatures

A type describes the shape of a piece of data: its fields and what kind of value each holds. A signature is the first line of a function: its name, what it takes in, and what it gives back. Together they are a contract for the code, written before the code exists. If the contract is wrong, the code built on it will be wrong, so this is the cheapest place to catch a misunderstanding.

```text
Before implementing <feature>, show me only the types and function signatures.
- Every new or changed type, with field names and types.
- Every new or changed function, as a signature with no body.
- One line under each signature saying what it returns in the failure case.
- Stop there and wait for my approval before writing any implementation.
```

**Example:** the contract for pull request 1, as approved before it was written.

```ts
type JobStatus = 'queued' | 'running' | 'backoff' | 'succeeded' | 'failed' | 'rejected';

interface Job    { /* ...existing fields */ attempt: number; retryAt: number | null }
interface Config { /* ...existing fields */ maxAttempts: number; backoffMs: number; timeoutMs: number }

type Event =
  | { type: 'submitted'; at: number; job: JobId; client: ClientId }
  | { type: 'finished'; at: number; job: JobId; attempt: number; ok: boolean; error?: string }
  | { type: 'tick'; at: number };

type Effect =
  | { type: 'start'; job: JobId; attempt: number; worker: WorkerSlot }
  | { type: 'cancel'; job: JobId; attempt: number; worker: WorkerSlot }
  | { type: 'wakeAt'; at: number }
  | { type: 'notify'; job: JobId; client: ClientId; outcome: 'succeeded' | 'failed' | 'rejected' };

function reduce(state: State, event: Event): Result;
// Failure case: a finished event for a superseded attempt returns the state unchanged and no effects.

function failAttempt(s: State, job: Job, error: string, effects: Effect[]): boolean;
// Failure case: returns false when the job has no attempts left; the job is then 'failed'.

type Handler = (job: JobId, attempt: number, signal: AbortSignal) => Promise<void>;
// Failure case: the promise rejects; after a cancel the rejection arrives as a stale result and is ignored.
```

## 3. State and sequence diagrams

**What they are.** Two standard kinds of diagram. A state diagram shows the conditions something can be in, such as "waiting", "running", and "failed", and what moves it from one to another. A sequence diagram shows messages passing between separate systems in the order they happen.

**Use them when** the question is "what can happen next from here?" or "which system talks to which, and in what order?"

**How it works.** The prompts ask for Mermaid, a simple text format that many tools turn into a drawn diagram automatically, including GitHub, most coding assistants, and the free site mermaid.live. If your tool shows raw text in place of a picture, paste the text into that site. The two diagrams below are Mermaid, drawn by GitHub from the text in this file.

```text
Draw a Mermaid state diagram for <component or workflow>.
- One node per state the code can actually be in. Use the names from the code.
- Label every transition with the event that causes it.
- Attach a note to any state that has a rule the code must never break.
- Include failure and timeout transitions.
- Maximum 12 states. If there are more, split into two diagrams and say where
  they join.
```

**Example:** the states of one jobq job, using the names of `JobStatus` in `types.ts`.

```mermaid
stateDiagram-v2
    [*] --> queued: submitted
    [*] --> rejected: submitted, queue full
    queued --> running: a worker is free
    running --> succeeded: finished ok
    running --> backoff: finished with error, or tick past timeoutMs
    running --> failed: error or timeout on the last attempt
    backoff --> queued: tick at retryAt
    succeeded --> [*]
    failed --> [*]
    rejected --> [*]
    note right of running
        Holds exactly one worker.
        A finished event counts only if
        its attempt equals job.attempt.
    end note
    note left of backoff
        retryAt = now + backoffMs x 2^(attempt - 1)
    end note
```

```text
Draw a Mermaid sequence diagram for <operation> across <service A>, <service B>,
and <service C>.
- One arrow per call or message, in the order they happen.
- Mark which calls are async.
- Show what happens when <the call most likely to fail> fails.
```

**Example:** one job across the client, the runtime, the reducer and the handler. Open arrowheads are async. The call most likely to fail is the handler, so the `else` branch shows it hanging.

```mermaid
sequenceDiagram
    participant C as Client
    participant R as Runtime
    participant F as reduce()
    participant H as Handler
    C->>R: submit(job)
    R->>F: submitted
    F-->>R: start(attempt 1), wakeAt(now + 500 ms)
    R-)H: run attempt 1 (async)
    alt handler finishes within 500 ms
        H--)R: resolve (async)
        R->>F: finished(attempt 1, ok)
        F-->>R: notify(succeeded)
        R-->>C: succeeded
    else handler hangs
        R->>F: tick at 500 ms
        F-->>R: cancel(attempt 1), wakeAt(retryAt)
        R-)H: abort signal (async, may be ignored)
        R->>F: tick at retryAt
        F-->>R: start(attempt 2)
        R-)H: run attempt 2 (async)
        H--)R: attempt 1 resolves late
        R->>F: finished(attempt 1, ok)
        F-->>R: no effects: stale result ignored
    end
```

## 4. Before-and-after page for a code change

**What it is.** A single web page that explains one proposed code change. Programmers call a proposed change a pull request, or PR: a bundle of edits submitted for review before it becomes part of the project.

**Use it when** you have to review or approve a change and want to understand its effect before reading the code line by line.

**What you need.** The assistant must be able to see the change, either as a pull request number or as two versions of the code to compare.

```text
Build one self-contained HTML file that explains <pull request #<n> / the
difference between <old version> and <new version>>.

Sections, as tabs or anchors at the top:
1. Overview: what the change does, in three sentences.
2. User-visible flow: two columns, Before and After. One row per step the user
   sees. Color each step: unchanged, changed, new, removed.
3. New pieces: every new file, type, or function, with one line on why it exists.
4. Limitations: what this change does not handle, and any behavior that is now
   worse.
5. Review guide: the five places in the change most worth reading closely, with
   file and line, and what to check at each.

Rules:
- Inline all CSS and JavaScript. No network requests.
- Use names from the code, not invented labels.
- If you are unsure about a behavior, say so in the page. Do not guess.
```

"Self-contained" in this prompt means the page is one file that opens in any browser with no internet connection and nothing to install.

**Example:** [examples/04-before-after/pr-1.html](examples/04-before-after/pr-1.html) ([try it live](https://stephengenusa.github.io/visual-specs-playbook/examples/04-before-after/pr-1.html)), for the [change](examples/04-before-after/pr-1-retries-and-timeouts.diff) that added retries and timeouts to jobq.

![A page with two columns headed Before and After, each listing the steps a client sees, with a colored dot per step](images/before-after.png)

*What you are looking at: the "User-visible flow" tab. Each row is a step a client sees. A red dot marks a step the change removes (a failed job reported at once), amber a changed step (a hung job, now cancelled), green the new steps (backoff, final failure after attempt 3, a late result ignored). The Limitations tab lists what got worse, with numbers from the recorded run and the load test.*

## 5. Simulator that runs your real code

**What it is.** A web page that draws your system as a diagram and plays real activity through it, one step at a time, using the same code that runs in production. You can pause, step backwards, and see what changed at each step and which line of code caused it.

**Use it when** the system reacts to things happening over time, such as requests arriving, jobs finishing, and timers firing, and you need to understand or check how it behaves. For this kind of system it can take the place of a written specification, because you watch the behavior directly instead of reading a description of it.

> [!IMPORTANT]
> This is the most demanding format in the document. Read the three conditions below before you start.

**What you need.** It depends on three conditions, and the first may require reorganizing your code:

1. **The decision-making code is separated from everything else.** Programmers call the required structure a reducer: one function that takes the current situation (the "state") and one thing that just happened (an "event"), and returns the new situation. It must not itself send network requests, write files, or call other services. It only decides what should happen, and other code carries those decisions out. This separation lets the same function run inside a web page.
2. **You have a recording of real events** from an actual run of the system. Invented events only show the cases you already thought of.
3. **The page uses your real function, not a copy.** If the assistant rewrites the logic for the page, the page shows what the assistant believes the code does, which is the thing you are trying to check.

The shape condition 1 asks for, as jobq has it:

```mermaid
flowchart LR
    S[("State")] --> R["reduce(state, event)<br/>no I/O, no clock, no randomness"]
    E["Event<br/>submitted, finished, tick"] --> R
    R --> S2[("New state")]
    R --> X["Effects<br/>start, cancel, wakeAt, notify"]
    X --> RT["Runtime<br/>timers, workers, handlers"]
    RT -- "results and timers<br/>become new events" --> E
    RT -. "records every event" .-> L[("events.jsonl")]
```

The work happens in three steps, each with a prompt below:

```mermaid
flowchart LR
    A["1. Plan the reducer<br/>analysis only"] -->|you approve| B["2. Record real events<br/>JSON Lines"]
    B --> C["3. Build the simulator<br/>bundles the real reducer"]
    C --> D{"A step surprises you?"}
    D -->|yes| Q["Ask why: a bug,<br/>or something to learn"]
    Q --> C
```

If your code is not yet organized as a reducer, start with this prompt. It asks for a plan only.

```text
I want the core logic of <module> expressed as one pure reducer:
reduce(state, event) -> { state, effects }.

Step 1, analysis only. Do not change code yet.
- List every piece of state <module> reads or writes.
- List every event that can change that state, including timers, retries, and
  failures.
- List every side effect (network, disk, model call, clock, randomness) and
  where it happens today.
- Show the proposed State type, Event union, and Effect union as types only.
- List anything that cannot be moved behind this boundary, and why.

Wait for my approval before step 2.
```

Next, record real events. The prompt asks for JSON Lines, a plain text format with one record per line.

```text
Add event recording to <module>.
- Every event passed to the reducer is appended to a JSON Lines file at
  <path>, with a timestamp and a sequence number.
- Recording is off by default and turned on with <setting name>.
- Recording must not change behavior or timing in any way the reducer can see.
- Add a test that replays a recorded file through the reducer and checks that
  the final state matches the live run.
```

For jobq this produced [`recordings/run-1.jsonl`](examples/jobq/recordings/run-1.jsonl), 109 events from 34 jobs over 3.2 seconds, and [`test/replay.test.ts`](examples/jobq/test/replay.test.ts), which passes.

Then build the simulator:

```text
Build one self-contained HTML file that simulates <system> using the real
production logic.

Inputs:
- Import the reducer from <path>. Bundle it into the page. Do not re-implement
  or paraphrase any of its logic. If something cannot be imported, stop and
  tell me.
- Load events from <recorded events file>. Embed them in the page.

Layout:
- A node graph with one node per state or stage, using the names from the code.
- Numbered edges between nodes for each transition.
- On each node, live counters for the items currently in it.
- A panel for shared resources (<worker pool, rate limit, permits>) drawn as
  slots that fill and empty.

Controls:
- Step forward, step back, jump to next event, play, pause.
- Speed selector from 2 to 1000 steps per second.
- A scrub bar across the whole recording.

Side panel, updated at every step:
- The event being applied.
- The state before and after, with changed fields highlighted.
- The source file and line of the reducer branch that handled the event.
- A running log of events.

Rules:
- Highlight the active node and animate the item moving along its edge.
- Inline all CSS and JavaScript. No network requests.
```

**Example:** [examples/05-simulator/simulator.html](examples/05-simulator/simulator.html) ([try it live](https://stephengenusa.github.io/visual-specs-playbook/examples/05-simulator/simulator.html)). A [build script](examples/tools/build.mjs) bundles `reducer.ts` into the page with only its type annotations removed.

![A track diagram of seven stages joined by numbered edges, two jobs moving along highlighted edges, three worker slots along the bottom, and a side panel with the event, changed fields and a highlighted source line](images/simulator.png)

*What you are looking at: step 50 of the recording, a timer tick. Two jobs are moving: `web-5` has run past its 500 ms timeout and goes down edge 5 to Backoff, and `mobile-2` takes the worker it freed, along edge 3. The `×` numbers count how often each edge has been used. The side panel shows the fields this event changed and the line in `reducer.ts` that handled it.*

Once it is running, step through it. Each time something moves in a way you did not expect, ask about it:

```text
At step <n> the item moved from <node A> to <node B>. Why?
Point to the reducer branch and the field in the state that caused it.
Is that the intended behavior? If the answer depends on something I have not
told you, ask me.
```

The steps that surprise you are where your understanding and the code disagree. Each one is either a bug or something you needed to learn.

## 6. Replay of a recorded run

**What it is.** The same kind of step-through page as section 5, built from a recording of a program running instead of from the program's own logic.

**Use it when** you want to understand existing code that you can't or don't want to reorganize, such as older software or software that works closely with the operating system.

**How it differs from section 5.** The assistant adds logging to the program, runs it once, and builds a page that plays the log back over a diagram. You can only see what happened during that one run, and you can't try "what if" changes. In exchange, no restructuring is needed.

```mermaid
flowchart LR
    P["Existing program<br/>left as it is"] --> T["Tracer wraps its functions<br/>from outside"]
    T --> RUN["Run once on<br/>one scenario"]
    RUN --> LOG[("Log: every call, return,<br/>thread and source line")]
    LOG --> V["Viewer groups calls<br/>into named states"]
    V --> PAGE["Replay page:<br/>only what was observed"]
```

```text
I want to replay a real run of <program> over a diagram of its states.

Part 1, recorder:
- Instrument <program> to log every <function call / API call / state change>
  with its arguments, return value, thread id, and source line.
- Write the log to <path>.
- Run it once on <scenario> and give me the log.

Part 2, viewer, as one self-contained HTML file:
- Group the program's code into at most 15 named states, by what the code is
  doing (startup, waiting, handling <X>, rendering, failure).
- Draw them as a node graph with edges for each observed transition.
- Replay the log over the graph: highlight the active state, and show one
  highlight per thread in a different color.
- Controls: step, play, pause, speed selector, scrub bar, jump to next state
  change.
- Side panel: the current call, the source line, the values of the main
  program variables, and a scrolling call log colored by thread.
- On each node, counters for how many times it has been entered and how many
  calls failed there.

Rules:
- Every state and transition must come from the log. Do not draw transitions
  that never happened in the recording.
- Inline all CSS and JavaScript. No network requests.
```

**Example:** jobq is already a reducer, so this example uses a different program: [a small "legacy" report exporter](examples/06-replay/legacy/exporter.js), written with callbacks and shared mutable state, which has two loops running on one event loop. [A tracer](examples/06-replay/legacy/trace.js) wraps its functions without editing it. The replay page is [examples/06-replay/replay.html](examples/06-replay/replay.html) ([try it live](https://stephengenusa.github.io/visual-specs-playbook/examples/06-replay/replay.html)).

![A graph of ten named states with curved arrows labelled with counts, an orange ring around Uploading and a dashed blue ring around Fetching a batch, and a side panel with the current call, its source line, program variables and a call log](images/replay.png)

*What you are looking at: record 514 of 1,296. The flusher thread (orange ring) is in `upload`. The main thread (dashed blue ring) is between calls, waiting on a timer, and was last fetching a batch. The ten states group 17 functions by what they do. Every arrow and every `×` count comes from the log. The "Writing" node is red because 9 of its calls have thrown so far. The side panel shows the line of `exporter.js` running now, the program variables (those that just changed are highlighted), and the call log colored by thread.*

## 7. Load simulation

**What it is.** A test that runs your system's logic thousands of times with randomly generated activity and many users at once, then reports any run where something went wrong.

**Use it when** several users or jobs share something limited, such as a fixed number of workers or a cap on requests per minute, and you need to know that nothing gets stuck forever and no limit is ever exceeded. These problems rarely show up in ordinary testing because they depend on unlucky timing.

**What you need.** The reducer structure from section 5. Because the logic is a single function with no network or disk access, a thousand simulated runs take seconds.

The first prompt produces the test. A "seed" is the starting number for a random generator: using the same seed again reproduces the same run exactly, so a failure can be replayed.

```mermaid
flowchart LR
    S["Seed n"] --> G["Generate a run:<br/>arrivals, failures, hangs,<br/>late and out-of-order results"]
    G --> R["Feed every event<br/>to the real reducer"]
    R --> C{"Every rule holds<br/>after every event?"}
    C -->|yes| N["Seed n + 1"]
    N --> G
    C -->|no| K["Shrink to the shortest<br/>sequence that still fails"]
    K --> P["Print the seed<br/>and the sequence"]
```

```text
Using the reducer at <path>, write a simulation test.

- Run <1,000> randomized event sequences with <8> concurrent <agents / users /
  jobs>, using a fixed seed per run so any run can be repeated.
- Generate only events that are possible in production, including failures,
  timeouts, retries, and out-of-order arrival.
- After each run, check:
  1. Every item that entered the system reached a final state.
  2. <shared resource> never exceeded <limit>.
  3. No item was processed twice.
  4. <any other rule that must always hold>
- For each failed check, print the seed and the shortest event sequence that
  reproduces it.
- Report how many runs passed, and the worst-case wait time for <resource>.
```

**Example:** [`test/load.sim.test.ts`](examples/jobq/test/load.sim.test.ts) with the world model in [`sim/world.ts`](examples/jobq/sim/world.ts). Its report:

```text
runs: 1000 (seeds 1..1000), 8 clients x 6 jobs, 159877 events in 12516 ms
passed: 1000/1000
worst-case wait for a worker: 1048 ms (seed 554)
peak handlers executing, counting cancelled ones that ignored the cancel: 7 (seed 346)
```

A test that always passes proves little until you have seen it fail. With the one-line guard that ignores stale results removed from `reducer.ts`, it fails 447 of the 1,000 seeds and prints the shortest failing sequence ([full report](examples/jobq/reports/load-sim-guard-removed.txt)):

```text
seed 1: worker pool exceeded (4 live attempts: c3-j5#1 c2-j3#2 c4-j6#2 c2-j6#2); shortest sequence, 7 events:
  {"type":"submitted","at":1277,"job":"c2-j3","client":"c2"}
  {"type":"submitted","at":1282,"job":"c4-j6","client":"c4"}
  {"type":"submitted","at":1466,"job":"c2-j6","client":"c2"}
  {"type":"submitted","at":1467,"job":"c3-j5","client":"c3"}
  {"type":"tick","at":2005}
  {"type":"tick","at":2363}
  {"type":"finished","job":"c2-j3","attempt":1,"at":2535,"ok":true}
```

Read top to bottom: four jobs fill three workers, `c2-j3` times out, its attempt 2 starts, and then attempt 1 reports late. Without the guard, that late result frees the worker attempt 2 is still using, so a fourth job starts. Writing this example also exposed a gap in the test itself. Its first version checked only the reducer's own slot table, so it passed with the guard removed. The check now counts the attempts actually running.

The second prompt adds the layered view to the simulator page from section 5, so you can watch a failing run:

```text
Extend the simulator page with a concurrency view.
- Draw one copy of the node graph per concurrent <agent / user / job>, stacked
  as layers.
- Give each one its own color, used for its items and for the shared slots
  it holds.
- Show the shared resource panel once, with slots colored by current holder.
- Let me load a failing seed from the simulation test and step through it.
```

![Eight copies of the track diagram stacked as tilted colored sheets, one per client, with worker slots along the bottom colored by the client holding them](images/load-sim-layers.png)

*[Try it live](https://stephengenusa.github.io/visual-specs-playbook/examples/05-simulator/simulator.html#seed=346&view=layers&step=64). What you are looking at: seed 346, the run with the most handlers executing at once, at step 64. Each sheet is one client's jobs on the same track diagram, in that client's color. The worker slots along the bottom are tinted by the client holding them. Under the event, the page reports whether every load-test rule still holds at this step.*

## 8. Overview documentation for a repository

**What it is.** A narrated video, or the same content as a web page or written document, that introduces a whole codebase to someone who has never seen it. A codebase kept under version control is called a repository, or repo.

**Use it when** you are bringing a new person onto a project, handing a project over, or publishing a project and want people to understand it quickly.

**The example this section is based on.** In September 2026 an investor named Deedy Das published a seven-and-a-half-minute video that an AI assistant had generated about SQLite. SQLite is one of the most widely used pieces of software in the world: a small database built into phones, web browsers, and many other products. Its source code is about 150 files and 220,000 lines. The assistant produced the script, the animated visuals, and the spoken narration. The video is a useful model because of two choices: every figure in it was measured from the code or from actually running it, and it is organized as a descent through five levels, each narrower and more concrete than the one before.

You don't need to know anything about SQLite or databases to use this section. The structure is what carries over to your own project.

### How the original video is built

| Starts at | Level | What the narrator covers | What is on screen |
|---|---|---|---|
| 0:00 | Opening | What the software is, where it runs, how widely it is used | One simple drawing and one sentence per idea |
| 0:25 | 1. The map | How many files and lines there are, which files are largest, and a warning that the largest are not the most important | The source code drawn as a city: one building per file, taller for longer files, grouped into districts by purpose |
| 1:05 | 2. The life of one operation | The stages every database query goes through, then the exact path one real query took from file to file, with a count of calls | The stages as labelled shapes, then the path traced through the city, then arcs between buildings showing calls |
| 3:25 | 3. The core building blocks | The three data structures used by the most files, each given a plain-English name | A ranked bar chart beside the real definition from the code |
| 4:20 | 4. One real run | How the test data was made, then the recorded steps of one query, including a loop it repeats | The query, the current step, the code that handles that step, and the raw recorded line |
| 6:15 | 5. One deep decision | Why the software chose to do the work in one order and not another, with its real cost figures, and its own estimate compared with what happened | A small decision tree beside the raw diagnostic output |

```mermaid
timeline
    title Five levels, each narrower than the last
    0m00s : Opening
         : what it is and where it runs
    0m25s : 1. The map
         : every file, as a city
    1m05s : 2. One operation
         : its path from file to file
    3m25s : 3. Building blocks
         : the most-used data structures
    4m20s : 4. One real run
         : recorded steps, with a loop
    6m15s : 5. One decision
         : its estimate beside what happened
```

### What the narration does

These observations come from the video's captions.

- There is one narrator, speaking about 850 words in seven and a half minutes. That is slow enough to read the screen while listening.
- Sentences are short and state facts. Nearly every one contains a number or a real name from the code.
- There is no praise and no selling. The size of the numbers makes the impression.
- The narrator says how each fact was obtained: the calls were recorded, the files were analyzed by a tool, the software was run with diagnostics switched on.
- Each level ends with a question or a pointer that the next level answers.
- The final level ends by comparing the software's own prediction with what really happened.

The screen and the voice have separate jobs. The screen shows evidence: a file name, line numbers, real code, real output. The voice explains what the evidence means. The narrator's sentences are not repeated on screen.

### Prompt

Run this with the assistant working inside a copy of the codebase. It proceeds in five stages and stops for your approval after the first two, because a wrong fact is cheap to correct in a list and expensive to correct in a finished video.

```mermaid
flowchart LR
    S1["1. Evidence<br/>measure, never estimate"] --> A1{"You approve"}
    A1 --> S2["2. Script<br/>narration, screen, data file"]
    S2 --> A2{"You approve"}
    A2 --> S3["3. Visuals<br/>scenes driven by the data"]
    S3 --> S4["4. Audio<br/>text-to-speech"]
    S4 --> S5["5. Render and check<br/>frames, numbers, sync"]
    A2 -. "page or document<br/>in place of video" .-> P["One HTML page<br/>or Markdown file"]
```

Three terms in the prompt: tree-sitter is a free tool that reads source code and reports its structure; text-to-speech is software that turns a written script into a spoken recording, sold by services such as ElevenLabs and Google; an environment variable is a named setting on your computer where a private access key can be stored so that it never appears in the prompt.

```text
Create a narrated overview video of this repository for a developer who has
never seen it. Target length: <7> minutes. Work in the stages below and stop
for my approval where it says so.

STAGE 1. EVIDENCE. Collect facts by measuring. Do not write any narration yet.
Save each result as a data file under <overview/data/>.

a. Inventory: every source file with its line count and the subsystem it
   belongs to. Derive subsystems from directories and from what the files
   include or import. Record the total file count and total lines.
b. Dependency graph: parse every file (tree-sitter or the language's own
   tooling) and record which files include or import which. Record the
   files that the most others depend on.
c. One real operation: pick the most representative thing this software does
   (<a query / a request / a build / a command>). Build the project with
   debugging or tracing on, run that one operation on realistic data, and
   record every function entered, in order, with its file. Record how the
   test data was made.
d. Call counts: from (c), the number of calls between each pair of files.
e. Core abstractions: for every type, struct, class, or interface, count how
   many files use it. Keep the top <3 to 5>.
f. One deep decision: find the single most interesting choice the software
   made during (c) (<a plan it chose, a cache hit or miss, a retry, a
   branch>). Turn on whatever debug output explains it and save the raw
   output.

For every fact, store the command that produced it. If something cannot be
measured, say so and leave it out. Never estimate.

Show me a one-page summary of the evidence. WAIT FOR APPROVAL.

STAGE 2. SCRIPT. Write the narration as a table with three columns:
narration, what is on screen, and the data file the facts come from.

Structure, in this order, each level narrower than the one before:
- Opening (20 to 30 seconds): what the project is, where it runs, why anyone
  uses it.
- Level 1, the map: the whole codebase at a glance, with real counts.
- Level 2, the life of one operation: its phases, then the route from (c)
  file by file, then the busiest calls from (d).
- Level 3, the core abstractions from (e), each with a plain-English name.
- Level 4, one real run: step through the recording from (c), including any
  loop.
- Level 5, one deep decision from (f): what was chosen, what was rejected,
  and the software's own estimate beside what actually happened.

Narration rules:
- About <120> words per minute.
- Short declarative sentences. One fact per sentence.
- Every sentence contains a number or a real name from the code, or links
  two sentences that do.
- No praise, no adjectives of quality, no "simply" or "just".
- Say how each fact was obtained the first time that method is used.
- End each level with a question or a pointer that the next level answers.
- Write file names and symbols the way they should be spoken, and keep a
  pronunciation list for the speech stage.

Show me the script. WAIT FOR APPROVAL.

STAGE 3. VISUALS. Build each level as an animated HTML scene, driven by the
data files so nothing is typed in by hand.

- Level 1: draw the source tree as an isometric city. One building per file,
  height by line count, one color and one labelled district per subsystem.
- Level 2: show the phases as labelled pills with the real entry-point names.
  Then trace the route through the city, lighting each file in turn. At each
  stop show a card with the file path, the line range, the real comment or
  code at those lines, and the call count. Then draw calls between files as
  arcs, labelled with counts.
- Level 3: a ranked bar chart of the abstractions beside the real definition
  of the one being discussed.
- Level 4: the operation being run, the current step, the source lines that
  handle it, and the raw trace line, advancing in time with the narration.
- Level 5: a small decision diagram beside the raw debug output it was drawn
  from.

Rules for every scene:
- One idea on screen at a time. On-screen text is evidence: a path, a line
  range, real source, or real output. Do not put narration sentences on
  screen, except one short line in the opening.
- A level label in the top-left corner and a depth gauge on the right edge.
- Light background for levels 1 to 3, dark for levels 4 and 5.
- Any code shown must be copied from the file at the cited lines.

STAGE 4. AUDIO. Generate narration with <text-to-speech service>, reading the
key from the environment variable <NAME>. One audio file per scene. Use the
pronunciation list. If no key is set, use a free option that runs locally and
tell me which one. Then set each scene's duration and animation timing from
the length of its audio.

STAGE 5. RENDER AND CHECK. Render the scenes to one MP4 at 1920x1080 and
write a captions file from the script. Then check the result:
- Extract one frame every 10 seconds and look at each for overlapping text,
  empty scenes, and text too small to read.
- Re-verify every number in the script against the data files.
- Confirm narration and visuals are in step at the start of each level.
List anything that failed and fix it before giving me the file.

Deliver: the MP4, the captions file, the script, and the data folder.
```

For a web page or written document in place of a video, run stages 1 and 2 only and then add:

```text
Produce the overview as <one self-contained HTML page / a Markdown document>
in place of a video. Keep the five levels as sections, turn each "on screen"
entry into a diagram or code excerpt, and keep the narration as the body text.
```

### The prompt run on this repository

The web-page form of the prompt, run on this repository's `examples/` folder. Stage 1 is [a script](examples/08-overview/evidence/collect.mjs) that writes [the evidence](examples/08-overview/data/) and [how each fact was obtained](examples/08-overview/data/commands.md). Stage 2 is [the script](examples/08-overview/script.md), 475 words. The page is [examples/08-overview/overview.html](examples/08-overview/overview.html) ([try it live](https://stephengenusa.github.io/visual-specs-playbook/examples/08-overview/overview.html)), built from those data files.

![An isometric city of colored blocks in nine labelled districts, the two tallest buildings and the two most-imported files labelled](images/overview-1.png)

*Level 1, the map. One building per file, height by line count, one district per subsystem. The two tallest buildings are pages; the two files the most others import are short ones in the core district.*

![A close view of the core district with three buildings lit and orange arcs between them, beside three code cards showing file paths, line ranges, code and call counts](images/overview-2.png)

*Level 2, one job. The traced job entered 78 functions in three files. Each card shows the file path, the line range, the code copied from those lines, and how many times the function ran.*

![A ranked bar chart of five type names beside the definition of the top one](images/overview-3.png)

*Level 3, the building blocks. The bars count the files that name each type. The ranking is measured, not an opinion about importance.*

![A dark table of eight events, each with its time, the reducer branch that handled it, its source line and the raw debug line](images/overview-4.png)

*Level 4, one real run. The background turns dark from this level down. The purple bar marks the loop: time out, back off, retry, twice. Grey rows are late results the reducer ignored.*

![A decision tree on a dark background, with a dashed rejected branch, a green chosen branch with the estimate beside the actual time, and an orange box stating what really happened, beside raw debug output](images/overview-5.png)

*Level 5, one decision. The reducer's estimate for the retry matched what happened. The orange box shows the guess it could not check: the attempt it cancelled at 501 ms would have succeeded at 903 ms.*

## 9. Playable game for teaching

**What it is.** A small game in a web page whose rules are your system's real logic. Players change the conditions and watch the consequences.

**Use it when** you need to explain how a system copes with load to people who will not read code or diagrams, for example in training, documentation, or a customer conversation. Queues, limits, and backlogs are easier to grasp by watching them fill up than by reading about them.

**What you need.** The reducer structure from section 5.

```text
Build a small browser game, as one self-contained HTML file, that teaches how
<system> handles load.

- Import the reducer from <path> and use it as the game's rules. Do not
  re-implement the logic.
- Show each stage of the pipeline as a building on a map, joined by paths.
- Show each <request> as a unit that walks the paths and queues at buildings.
- Show shared limits (<worker pool, rate limit>) as capacity on the buildings.
- Let the player change <arrival rate, pool size, a failure toggle> and watch
  what happens.
- Show a running score: completed, waiting, refused, failed.
- Add a hover tooltip on every unit that says why it is waiting.
```

**Example:** [examples/09-game/game.html](examples/09-game/game.html), "Job Yard" ([play it live](https://stephengenusa.github.io/visual-specs-playbook/examples/09-game/game.html)).

![A pixel-art map with a gate, a fenced queue yard full of small figures, a workshop with three bays, a cooldown hut, a shipping dock and a scrap heap joined by roads, a tooltip over one figure, and a side panel with scores and sliders](images/game.png)

*What you are looking at: 45 seconds into a shift at 2 arrivals a second with the faulty render library switched on. Every figure is one job, colored by its status. The workshop's three bays are full, with a progress bar over each, and the queue yard is full, so the gate is turning jobs away down the left-hand road. The tooltip explains why one job is waiting. The yard reads 14/12 because retries are allowed past the queue limit, a limitation the [before-and-after page](#4-before-and-after-page-for-a-code-change) lists.*

## Rules that keep this useful

```mermaid
flowchart LR
    C["The code changes"] --> G["Generate a new picture<br/>from the code"]
    G --> L["Look, and ask about<br/>whatever surprises you"]
    L --> U["Understand,<br/>or fix the bug"]
    U --> T["Throw the picture away"]
    T --> C
```

- **Throw the pictures away.** Every diagram, page, and video here is generated from the code. When the code changes, generate a new one. A diagram that someone updates by hand will fall behind the code and start to mislead.
- **Keep one short written document** for what code cannot express: what the project is for, the constraints it must respect, and why other approaches were rejected.
- **Stop at the simplest version that answers your question.** The developer who published the simulator idea reported that the plain diagram gave about nine-tenths of the benefit. The layered view in section 7 and the game in section 9 are for specific questions about load and for teaching.
- **Check that a simulator is running the real thing.** A simulator is only evidence if it uses the production code and recorded events. Confirm both before trusting what it shows.
- **Check that a test can fail.** Break the rule it guards and run it again, as section 7 does. A test that never fails may not be checking anything.

## Glossary

- **Agent, coding agent, coding assistant:** an AI tool that reads and writes code in your project when asked. Examples are Claude Code, Codex, and Cursor.
- **ASD-STE100:** Simplified Technical English, a strict writing standard from the aerospace industry.
- **Async (asynchronous):** work that is handed off to run later or elsewhere, so the caller does not wait for it.
- **Backoff:** waiting before retrying something that failed, usually longer after each failure.
- **Call stack:** the chain of functions that call one another to carry out one action.
- **Component:** one self-contained piece of a user interface.
- **Concurrency:** several things happening at the same time and sharing resources.
- **Diff:** a listing of what changed between two versions, with `+` for added lines and `-` for removed ones.
- **Effect:** in a reducer design, an instruction the reducer returns for other code to carry out, such as "start this job" or "wake me at this time".
- **Event:** one thing that happened, such as a request arriving or a timer firing.
- **HTML file, self-contained:** a web page saved as one file that opens in a browser with no internet connection.
- **Hook:** in some user-interface frameworks, a small function a component uses to hold data or react to changes.
- **JSON Lines:** a text file with one data record per line.
- **Mermaid:** a text format for describing diagrams that many tools draw automatically.
- **Module:** a self-contained part of a codebase.
- **Pull request (PR):** a proposed set of code changes submitted for review.
- **Reducer:** a function that takes the current state and one event and returns the new state, without doing anything else.
- **Repository (repo):** a project's code and its history of changes.
- **Seed:** the starting number for a random generator; reusing it reproduces the same sequence.
- **Skill:** an installable add-on that teaches a coding assistant a specific task.
- **Spec (specification):** a written description of what software should do.
- **State:** everything a system currently remembers; also, one of the named conditions it can be in.
- **Text-to-speech (TTS):** software that turns written text into spoken audio.
- **Thread:** one of several lines of work a program runs at the same time.
- **Trace:** a recorded log of what a program did, step by step.
- **Type and signature:** the shape of a piece of data, and the first line of a function stating what it takes and returns.

## Sources

The ideas behind the formats come from posts on the social network X, published between August and October 2026. The examples and images in this repository were made for it, by running the prompts against jobq.

- [Andrej Karpathy, on understanding the output of AI models](https://x.com/karpathy/status/2105819303471976479). The source for the order of formats in this document: plain language, then diagrams, then web pages, then video. Also the source for the ASD-STE100 technique in section 1.
- [A developer posting as dearlordylord, on simulators in place of written specifications](https://x.com/ohdearlordylord/status/2109688959890530676). The source for sections 5, 7, and 9. The project shown there is public on GitHub as `dearlordylord/hapsland`.
- [Dex Horthy of the company HumanLayer, on the show-me add-on](https://x.com/dexhorthy/article/2087569590268391897). The source for sections 2 and 3.
- [Ben Holmes, a developer, on a before-and-after page for a code change](https://x.com/BHolmesDev/status/2106829942206173497). The source for section 4.
- [Deedy Das, an investor, on a generated overview video for SQLite](https://x.com/deedydas/status/2104391577091407965). The source for section 8.
- [The post carrying the quote at the top](https://x.com/deedydas/status/2104399944555872304).
- Section 6 is based on a short screen recording saved alongside the dearlordylord posts. Its author is not known.

## License

- **Code** (everything under `examples/`, including the generated pages): [MIT](LICENSE).
- **Documentation** (this README, the other Markdown files, and the images in `images/`): [CC BY 4.0](LICENSE-docs).

Copyright © 2026 Stephen Genusa.
