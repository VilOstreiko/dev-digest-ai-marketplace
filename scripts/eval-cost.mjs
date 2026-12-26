import { existsSync, globSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { parseArgs } from 'node:util';

const USAGE = 'usage: eval-cost.mjs [--out <file.json>] <aggregate-result.json>...';

const { values, positionals } = parseArgs({
  options: { out: { type: 'string' } },
  allowPositionals: true,
});
if (positionals.length === 0) {
  console.error(USAGE);
  process.exit(2);
}

const readLines = (file) =>
  readFileSync(file, 'utf8')
    .split('\n')
    .filter(Boolean)
    .map((line) => JSON.parse(line));

function median(numbers) {
  const sorted = [...numbers].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
}

function readTranscripts(tracePath) {
  const config = join(dirname(dirname(tracePath)), 'config', 'projects');
  const apiCalls = new Set();
  const toolCalls = new Set();
  const files = globSync('**/*.jsonl', { cwd: config });
  if (files.length === 0) throw new Error(`no transcripts below ${config}; run the evals with --keep-temp`);
  for (const file of files) {
    for (const row of readLines(join(config, file))) {
      if (row.type !== 'assistant' || row.message.model === '<synthetic>') continue;
      apiCalls.add(row.message.id);
      for (const block of row.message.content) if (block.type === 'tool_use') toolCalls.add(block.id);
    }
  }
  return { apiCalls: apiCalls.size, toolCalls: toolCalls.size };
}

function readRun(name, run) {
  if (!existsSync(run.tracePath)) throw new Error(`${name}: ${run.tracePath} is gone; run the evals with --keep-temp`);
  const result = readLines(run.tracePath).findLast((row) => row.type === 'result');
  if (!result) throw new Error(`${name}: ${run.tracePath} has no result`);
  const models = Object.entries(result.modelUsage);
  const sum = (field) => models.reduce((total, [, usage]) => total + usage[field], 0);
  return {
    case: name,
    passed: run.passed,
    failedGraders: run.graders.filter((grader) => !grader.passed).map((grader) => grader.name),
    costUsd: result.total_cost_usd,
    seconds: result.duration_ms / 1000,
    models: models.map(([model]) => model),
    input: sum('inputTokens'),
    output: sum('outputTokens'),
    cacheRead: sum('cacheReadInputTokens'),
    cacheWrite: sum('cacheCreationInputTokens'),
    ...readTranscripts(run.tracePath),
  };
}

const runs = positionals.flatMap((file) =>
  JSON.parse(readFileSync(file, 'utf8')).cases.flatMap((entry) =>
    entry.arms.with.map((run) => readRun(entry.name, run)),
  ),
);
if (values.out) writeFileSync(values.out, `${JSON.stringify(runs, null, 2)}\n`);

const whole = (n) => Math.round(n).toLocaleString('en-US');
console.log('| Case | Passed | Cost, $ (min–max) | Latency, s (min–max) | Input | Output | Cache read | Cache write | API calls | Tool calls |');
console.log('|---|---|---|---|---|---|---|---|---|---|');
for (const [name, group] of Object.entries(Object.groupBy(runs, (run) => run.case))) {
  const of = (field) => group.map((run) => run[field]);
  const spread = (field, digits) =>
    `${median(of(field)).toFixed(digits)} (${Math.min(...of(field)).toFixed(digits)}–${Math.max(...of(field)).toFixed(digits)})`;
  const cells = ['input', 'output', 'cacheRead', 'cacheWrite', 'apiCalls', 'toolCalls'].map((field) => whole(median(of(field))));
  const passed = group.filter((run) => run.passed).length;
  console.log(`| \`${name}\` | ${passed}/${group.length} | ${spread('costUsd', 3)} | ${spread('seconds', 1)} | ${cells.join(' | ')} |`);
}
for (const run of runs.filter((entry) => !entry.passed)) console.log(`FAILED ${run.case}: ${run.failedGraders.join(', ') || 'no grader result'}`);
