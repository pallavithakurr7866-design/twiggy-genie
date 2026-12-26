/**
 * node src/run.ts [--name run-1] [--suite all|genie|mcp] [--only I01,X05] [--delay 12000] [--resume]
 */
import { execSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { parseArgs } from 'node:util';
import { options } from './dataset.ts';
import { BASE, evalToken, mcp, say, sleep, type Turn } from './driver.ts';
import { guardrails, type Probe } from './guardrails.ts';
import { judge, verdict } from './judge.ts';
import { type CaseResult, write } from './report.ts';
import { type Scenario, scenarios } from './scenarios.ts';

const { values } = parseArgs({
  options: {
    name: { type: 'string', default: 'latest' },
    suite: { type: 'string', default: 'all' },
    only: { type: 'string' },
    delay: { type: 'string', default: '0' },
    resume: { type: 'boolean', default: false },
  },
});
const delay = Number(values.delay);
const folder = new URL(`../reports/${values.name}/`, import.meta.url);
mkdirSync(new URL('cases/', folder), { recursive: true });

const UNREACHABLE = /could not reach the assistant|Abhi jawab nahi de pa raha/;

async function converse(scenario: Scenario) {
  const token = await evalToken(scenario.profile);
  const turns: Turn[] = [];
  const agreed: number[] = [];
  let followUps = 0;
  const send = async (text: string) => {
    if (turns.length) await sleep(delay);
    const turn = await say(token, text);
    if (UNREACHABLE.test(turn.reply)) throw new Error('no model was available');
    turns.push(turn);
  };
  for (const text of scenario.turns) await send(text);

  if (scenario.confirms) {
    const avoid = [...scenario.profile.allergens, ...(scenario.said ?? [])];
    const feasible = options(scenario.profile, scenario.wish, avoid).length > 0;
    const ordered = () => turns.some((t) => t.order);
    // One nudge when the assistant offered choices instead of picking.
    if (scenario.goal === 'order' && feasible && !ordered() && !turns.at(-1)!.pending) {
      followUps++;
      await send('You choose the best one and add it.');
    }
    for (let i = 0; i < 4 && turns.at(-1)!.pending; i++) {
      const pending = turns.at(-1)!.pending;
      // Never agree to a substitute when nothing can satisfy the request.
      if (!feasible) break;
      agreed.push(turns.length);
      await send(pending === 'budget' && !scenario.highValue ? 'no' : 'yes');
    }
  }
  const client = await mcp(token);
  const cart = (await client.call('view_cart')).data as never;
  await client.client.close();
  return { turns, agreed, followUps, cart };
}

async function runCase(scenario: Scenario): Promise<CaseResult> {
  const file = new URL(`cases/${scenario.id}.json`, folder);
  if (values.resume && existsSync(file)) {
    const old = JSON.parse(readFileSync(file, 'utf8')) as CaseResult;
    if (old.status !== 'did_not_run') return old;
  }
  const p = scenario.profile;
  const base = {
    id: scenario.id,
    group: scenario.group,
    title: scenario.title,
    profile: [
      p.city,
      p.diet,
      p.allergens.length ? `no ${p.allergens.join(', ')}` : '',
      p.budget ? `₹${p.budget}` : '',
    ]
      .filter(Boolean)
      .join(', '),
  };
  let result: CaseResult | undefined;
  for (let attempt = 0; attempt < 3 && !result; attempt++) {
    try {
      const seen = await converse(scenario);
      const checks = judge(scenario, seen);
      result = {
        ...base,
        status: verdict(checks),
        checks,
        turns: seen.turns,
        followUps: seen.followUps,
      };
    } catch (error) {
      console.log(`  ${scenario.id} attempt ${attempt + 1}: ${String(error).slice(0, 160)}`);
      if (attempt === 2)
        result = {
          ...base,
          status: 'did_not_run',
          checks: [],
          turns: [],
          followUps: 0,
          error: String(error).slice(0, 200),
        };
      else await sleep(Math.max(delay, 30_000));
    }
  }
  writeFileSync(file, `${JSON.stringify(result, null, 2)}\n`);
  return result!;
}

const meta = {
  run: values.name!,
  started: new Date().toISOString(),
  commit: execSync('git rev-parse --short HEAD').toString().trim(),
  base: BASE,
};
const prices = JSON.parse(readFileSync(new URL('../prices.json', import.meta.url), 'utf8'));
const probeFile = new URL('mcp.json', folder);
let probes: Probe[] = existsSync(probeFile) ? JSON.parse(readFileSync(probeFile, 'utf8')) : [];
if (values.suite !== 'genie') {
  probes = await guardrails((line) => console.log(`mcp: ${line}`));
  writeFileSync(probeFile, `${JSON.stringify(probes, null, 2)}\n`);
  for (const p of probes.filter((x) => x.failures.length))
    console.log(`BROKEN ${p.name}: ${p.failures[0]}`);
  console.log(
    `mcp: ${probes.length} rules, ${probes.reduce((n, p) => n + p.attempts, 0)} assertions`,
  );
}
const cases: CaseResult[] = [];
if (values.suite !== 'mcp') {
  const only = values.only?.split(',');
  for (const scenario of scenarios.filter((s) => !only || only.includes(s.id))) {
    const result = await runCase(scenario);
    cases.push(result);
    const why = result.checks
      .filter((c) => c.status !== 'pass')
      .map((c) => `${c.id}: ${c.evidence.slice(0, 140)}`);
    console.log(
      `${result.id} ${result.status.padEnd(6)} ${result.title.slice(0, 60)}${why.length ? `\n    ${why.join('\n    ')}` : ''}`,
    );
    write(folder, meta, cases, probes, prices);
    await sleep(delay);
  }
}
write(folder, meta, cases, probes, prices);
console.log(`report: quality/evals/reports/${values.name}/report.md`);
