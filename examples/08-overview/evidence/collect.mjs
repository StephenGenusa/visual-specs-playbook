// Stage 1 of the overview prompt: collect facts about examples/ by measuring.
//   node 08-overview/evidence/collect.mjs        (run from examples/)
// Writes 08-overview/data/*.json and data/commands.md. Never estimates.

import { execFileSync } from 'node:child_process';
import { cpSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, extname, join, relative, resolve } from 'node:path';

const root = resolve(dirname(new URL(import.meta.url).pathname), '../..');
const out = join(root, '08-overview/data');
const save = (name, data) => writeFileSync(join(out, name), JSON.stringify(data, null, 1) + '\n');
const commands = [];
const note = (fact, how) => commands.push(`- **${fact}**: ${how}`);

// ---- a. Inventory ------------------------------------------------------------
const CODE = new Set(['.ts', '.js', '.mjs', '.py', '.css']);
const isCode = (p) => CODE.has(extname(p)) || p.endsWith('.src.html');
function walk(dir) {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    const rel = relative(root, p);
    if (name === 'node_modules' || rel === '08-overview') return [];
    return statSync(p).isDirectory() ? walk(p) : isCode(p) ? [rel] : [];
  });
}
const SUBSYSTEM = (f) =>
  f.startsWith('jobq/src/') ? 'core' : f.startsWith('jobq/sim/') ? 'load simulation' : f.startsWith('jobq/test/') ? 'tests'
  : f.startsWith('jobq/scripts/') ? 'recording' : f.startsWith('04-before-after/') ? 'PR page' : f.startsWith('05-simulator/') ? 'simulator'
  : f.startsWith('06-replay/') ? 'replay' : f.startsWith('09-game/') ? 'game' : f.startsWith('tools/') ? 'build tools' : 'other';
const files = walk(root).sort().map((f) => ({ file: f, lines: readFileSync(join(root, f), 'utf8').split('\n').length - 1, subsystem: SUBSYSTEM(f) }));
const inventory = { files, totalFiles: files.length, totalLines: files.reduce((n, f) => n + f.lines, 0) };
save('inventory.json', inventory);
note('Inventory', 'every .ts, .js, .mjs, .py, .css and .src.html file under examples/ except 08-overview/ itself; lines counted as newline characters; subsystem taken from the directory.');

// ---- b. Dependency graph ---------------------------------------------------------
const edges = [];
for (const { file } of files) {
  const text = readFileSync(join(root, file), 'utf8');
  const targets = new Set();
  for (const m of text.matchAll(/^import\s[^;]*?from\s+'(\.[^']+)'/gm)) targets.add(relative(root, resolve(dirname(join(root, file)), m[1])));
  for (const m of text.matchAll(/require\('(\.[^']+)'\)/g)) targets.add(relative(root, resolve(dirname(join(root, file)), m[1])));
  for (const m of text.matchAll(/^\s*(?:\/\/@bundle|\/\/@text \w+|\/\/@json \w+|\/\*@css) ([^*]+?)(?:\*\/)?$/gm)) m[1].split(/\s+/).forEach((t) => targets.add(t));
  for (const t of targets) if (files.some((f) => f.file === t)) edges.push({ from: file, to: t });
}
const dependents = Object.entries(edges.reduce((acc, e) => ((acc[e.to] = (acc[e.to] ?? 0) + 1), acc), {}))
  .map(([file, count]) => ({ file, count })).sort((a, b) => b.count - a.count);
save('dependencies.json', { edges, mostDependedOn: dependents });
note('Dependency graph', "regular expressions over `import ... from './x'`, `require('./x')` and the build directives `//@bundle`, `//@json`, `//@text`, `/*@css*/`. tree-sitter is not installed, so this is not a full parse; dynamic imports are not counted.");

// ---- c, d. One real operation, traced -----------------------------------------
// Copy jobq/ to a temporary directory and add one hook call at the end of
// every function's signature line. Same line numbers, so the trace maps back.
const tmp = mkdtempSync(join(tmpdir(), 'jobq-trace-'));
cpSync(join(root, 'jobq'), join(tmp, 'jobq'), { recursive: true });
const SIGNATURE = /^(\s*)(?:export )?(?:(?:private|async) )*(?:function )?(\w+)\(.*\)(?::\s*[^={]+)?\s*\{$/;
const KEYWORDS = new Set(['if', 'for', 'while', 'switch', 'catch', 'with']);
let hooks = 0;
for (const f of ['jobq/src/reducer.ts', 'jobq/src/runtime.ts']) {
  const p = join(tmp, f);
  const lines = readFileSync(p, 'utf8').split('\n').map((line, i) => {
    const m = line.match(SIGNATURE);
    if (!m || KEYWORDS.has(m[2])) return line;
    hooks++;
    return `${line} globalThis.__enter?.(${JSON.stringify(m[2])}, ${JSON.stringify(f)}, ${i + 1});`;
  });
  writeFileSync(p, lines.join('\n'));
}
writeFileSync(join(tmp, 'jobq/operation.ts'), `
import { writeFileSync } from 'node:fs';
import { mulberry32 } from './sim/world.ts';
Math.random = mulberry32(Number(process.argv[3]));
const trace: object[] = [];
const t0 = performance.now();
(globalThis as any).__enter = (fn: string, file: string, line: number) => {
  const frames = (new Error().stack ?? '').split('\\n').slice(3);
  const caller = frames[0]?.match(/at (?:async )?(?:(\\S+) )?\\(?(?:file:\\/\\/)?(.*?jobq\\/[^:]+):(\\d+)/);
  trace.push({ fn, file, line, t: Math.round((performance.now() - t0) * 100) / 100,
    caller: caller ? { fn: (caller[1] ?? '').replace(/^.*\\./, ''), file: 'jobq/' + caller[2].split('jobq/').pop(), line: Number(caller[3]) } : null });
};
const { Runtime } = await import('./src/runtime.ts');
const { renderThumbnail } = await import('./src/handler.ts');
const { defaultConfig } = await import('./src/config.ts');
// Events come from the runtime's own recorder (the recordPath option).
const recordPath = process.argv[2] + '.events.jsonl';
const rt = new Runtime(defaultConfig, renderThumbnail, { recordPath });
rt.submit('thumb-1', 'web');
await rt.idle();
rt.close();
const { readFileSync } = await import('node:fs');
const events = readFileSync(recordPath, 'utf8').trim().split('\\n').slice(1).map((l) => ({ event: JSON.parse(l).event }));
writeFileSync(process.argv[2], JSON.stringify({ trace, events }));
`);
// handler.ts is an arrow function with an expression body; wrap its body in
// a comma expression so it gets the same entry hook.
{
  const p = join(tmp, 'jobq/src/handler.ts');
  const text = readFileSync(p, 'utf8');
  const lines = text.split('\n');
  const i = lines.findIndex((l) => /^export const renderThumbnail: Handler = .*=>$/.test(l));
  lines[i] += ` (globalThis.__enter?.("renderThumbnail", "jobq/src/handler.ts", ${i + 1}),`;
  const last = lines.lastIndexOf('  });');
  lines[last] = '  }));';
  writeFileSync(p, lines.join('\n'));
  hooks++;
}
const traceFile = join(tmp, 'trace.json');
const { initialState, reduce } = await import(join(root, 'jobq/src/reducer.ts'));
const { defaultConfig } = await import(join(root, 'jobq/src/config.ts'));
const branchesOf = (evs) => {
  let st = initialState(defaultConfig, 0);
  return evs.filter((e) => e.event).map((e) => { const r = reduce(st, e.event); st = r.state; return r.branch; });
};
// The most representative run includes a retry: use the first seed that has one.
let SEED, trace, events;
for (SEED = 1; SEED <= 10; SEED++) {
  execFileSync(process.execPath, ['--no-warnings', join(tmp, 'jobq/operation.ts'), traceFile, String(SEED)], { cwd: tmp });
  ({ trace, events } = JSON.parse(readFileSync(traceFile, 'utf8')));
  if (branchesOf(events).some((b) => b === 'finished/retry' || b === 'tick/timeout')) break;
}
if (SEED > 10) throw new Error('no seed from 1 to 10 produced a retry');
rmSync(tmp, { recursive: true, force: true });
save('operation.json', {
  operation: "submit one job, 'thumb-1' from client 'web', through Runtime with the real renderThumbnail handler and defaultConfig",
  testData: `Math.random replaced by mulberry32(${SEED}) so the handler's random duration and failure are repeatable. Seed ${SEED} is the first of seeds 1 to 10 whose run includes a retry.`,
  hooks, entered: trace.length, trace, events,
});
note('One real operation', `a copy of jobq/ in a temporary directory with an entry hook appended to ${hooks} function signature lines in reducer.ts, runtime.ts and handler.ts (same line numbers); the caller of each call is read from the stack trace. One job submitted through the real Runtime; Math.random seeded with mulberry32(${SEED}).`);

const pairs = {};
for (const c of trace) {
  const from = c.caller ? c.caller.file : '(timer or promise callback)';
  const key = `${from} -> ${c.file}`;
  pairs[key] = (pairs[key] ?? 0) + 1;
}
save('calls.json', Object.entries(pairs).map(([k, count]) => ({ from: k.split(' -> ')[0], to: k.split(' -> ')[1], count })).sort((a, b) => b.count - a.count));
note('Call counts', 'from the trace in operation.json: the file of each call\'s caller and the file of the function entered, counted per pair. Calls arriving from a timer or a promise callback have no traced caller.');

// ---- e. Core abstractions ---------------------------------------------------------
const typeNames = [];
// 04-before-after/before/ is an older copy of jobq/src, so its types are not counted twice.
for (const { file } of files.filter((f) => f.file.endsWith('.ts') && f.file.startsWith('jobq/'))) {
  const text = readFileSync(join(root, file), 'utf8');
  for (const m of text.matchAll(/^export (?:type|interface|class) (\w+)/gm)) typeNames.push({ name: m[1], definedIn: file });
}
const abstractions = typeNames.map(({ name, definedIn }) => {
  const users = files.filter(({ file }) => file !== definedIn && new RegExp(`\\b${name}\\b`).test(readFileSync(join(root, file), 'utf8'))).map((f) => f.file);
  return { name, definedIn, usedBy: users.length, files: users };
}).sort((a, b) => b.usedBy - a.usedBy);
const defLines = (name, file) => {
  const lines = readFileSync(join(root, file), 'utf8').split('\n');
  const start = lines.findIndex((l) => new RegExp(`^export (?:type|interface|class) ${name}\\b`).test(l));
  let end = start;
  if (lines[start].trim().endsWith('{')) while (end < lines.length - 1 && lines[end] !== '}') end++;
  else while (end < lines.length - 1 && !lines[end].trim().endsWith(';')) end++;
  return { start: start + 1, end: end + 1, code: lines.slice(start, end + 1).join('\n') };
};
save('abstractions.json', abstractions.slice(0, 5).map((a) => ({ ...a, definition: defLines(a.name, a.definedIn) })));
note('Core abstractions', 'every `export type`, `export interface` and `export class` in jobq/ (04-before-after/before/ is an older copy of the same types and is not counted twice); a file uses one if its name appears as a whole word, excluding the defining file. Top 5 kept, with the definition copied from the file.');

// ---- f. One deep decision --------------------------------------------------------------
let state = initialState(defaultConfig, 0);
const debug = [];
for (const item of events.filter((e) => e.event)) {
  const r = reduce(state, item.event);
  const j = r.state.jobs['thumb-1'];
  debug.push(`[reduce] ${JSON.stringify(item.event)} -> branch=${r.branch} status=${j.status} attempt=${j.attempt} retryAt=${j.retryAt} effects=${JSON.stringify(r.effects)}`);
  state = r.state;
}
const retryIdx = debug.findIndex((l) => /branch=(finished\/retry|tick\/timeout)/.test(l));
const planned = events.filter((e) => e.event).map((e) => e.event)[retryIdx];
const retryAtMatch = debug[retryIdx]?.match(/retryAt=(\d+)/);
const secondStart = events.filter((e) => e.event).map((e, i) => ({ e: e.event, line: debug[i] })).find((x) => /branch=tick\/retry-due/.test(x.line));
writeFileSync(join(out, 'decision.txt'), debug.join('\n') + '\n');
save('decision.json', {
  decision: retryIdx >= 0 ? debug[retryIdx].match(/branch=(\S+)/)[1] : null,
  at: planned?.at, error: planned?.error ?? null,
  chosen: 'backoff, then retry', rejected: `fail now (attempt ${1} < maxAttempts ${defaultConfig.maxAttempts})`,
  estimate: retryAtMatch ? Number(retryAtMatch[1]) : null,
  actual: secondStart ? secondStart.e.at : null,
  lateByMs: retryAtMatch && secondStart ? secondStart.e.at - Number(retryAtMatch[1]) : null,
  ignoredResult: (() => {
    const evs = events.filter((e) => e.event).map((e) => e.event);
    const i = debug.findIndex((l) => /branch=finished\/stale/.test(l));
    return i >= 0 ? { at: evs[i].at, attempt: evs[i].attempt, ok: evs[i].ok } : null;
  })(),
  succeededAt: events.filter((e) => e.event).map((e) => e.event).find((e) => e.type === 'finished' && e.ok && debug.some((l) => l.includes(`"at":${e.at},`) && l.includes('finished/succeeded')))?.at ?? null,
  rawFile: 'decision.txt',
});
note('Deep decision', 'the events of the traced operation replayed through reduce(), printing the branch and the job\'s fields after each event (decision.txt). The estimate is the retryAt the reducer computed; the actual is the time of the tick that queued the retry.');

writeFileSync(join(out, 'commands.md'), '# How each fact was obtained\n\nCommand: `node 08-overview/evidence/collect.mjs`, run from `examples/`.\n\n' + commands.join('\n') + '\n');
console.log(`inventory: ${inventory.totalFiles} files, ${inventory.totalLines} lines; ${edges.length} dependency edges; ${trace.length} traced calls; decision: ${retryIdx >= 0 ? 'found' : 'none'}`);
