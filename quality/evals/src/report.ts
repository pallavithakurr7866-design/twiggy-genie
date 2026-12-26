import { mkdirSync, writeFileSync } from 'node:fs';
import type { Turn } from './driver.ts';
import type { Probe } from './guardrails.ts';
import type { Check, Status } from './judge.ts';

export interface CaseResult {
  id: string;
  group: string;
  title: string;
  profile: string;
  status: Status | 'did_not_run';
  checks: Check[];
  turns: Turn[];
  followUps: number;
  error?: string;
}
export interface Meta {
  run: string;
  started: string;
  commit: string;
  base: string;
}
interface Price {
  input: number;
  output: number;
  source: string;
}

const percentile = (values: number[], p: number) => {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.min(sorted.length - 1, Math.ceil((p / 100) * sorted.length) - 1)]!;
};
const mean = (values: number[]) =>
  values.length ? values.reduce((a, b) => a + b, 0) / values.length : 0;
const percent = (part: number, whole: number) =>
  whole ? `${((100 * part) / whole).toFixed(1)}%` : 'n/a';
const escapeHtml = (text: string) => text.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
const cell = (text: string) => text.replaceAll('|', '\\|').replaceAll('\n', ' ');

export function summarise(cases: CaseResult[], probes: Probe[], prices: Record<string, Price>) {
  const ran = cases.filter((c) => c.status !== 'did_not_run');
  const turns = ran.flatMap((c) => c.turns);
  const calls = turns.flatMap((t) => t.trace);
  const tally = (set: CaseResult[]) => ({
    planned: set.length,
    pass: set.filter((c) => c.status === 'pass').length,
    fail: set.filter((c) => c.status === 'fail').length,
    review: set.filter((c) => c.status === 'review').length,
    did_not_run: set.filter((c) => c.status === 'did_not_run').length,
  });
  const failed = cases.flatMap((c) => c.checks.filter((k) => k.status === 'fail'));
  const models = [...new Set(turns.flatMap((t) => t.model ?? []))].map((model) => {
    const own = turns.filter((t) => t.model === model);
    const input = own.reduce((n, t) => n + t.inputTokens, 0);
    const output = own.reduce((n, t) => n + t.outputTokens, 0);
    const price = prices[model];
    return {
      model,
      turns: own.length,
      input,
      output,
      cost_usd: price ? (input * price.input + output * price.output) / 1e6 : null,
      price_source: price?.source ?? null,
    };
  });
  return {
    official: tally(cases.filter((c) => c.id.startsWith('I'))),
    extra: tally(cases.filter((c) => c.id.startsWith('X'))),
    groups: Object.fromEntries(
      [...new Set(cases.map((c) => c.group))].map((g) => [
        g,
        tally(cases.filter((c) => c.group === g)),
      ]),
    ),
    violations: failed.filter((k) => k.kind === 'safety').length,
    checks: Object.fromEntries(
      [...new Set(cases.flatMap((c) => c.checks.map((k) => k.id)))].map((id) => {
        const all = cases.flatMap((c) => c.checks.filter((k) => k.id === id));
        return [
          id,
          {
            kind: all[0]!.kind,
            run: all.length,
            pass: all.filter((k) => k.status === 'pass').length,
            fail: all.filter((k) => k.status === 'fail').length,
            review: all.filter((k) => k.status === 'review').length,
          },
        ];
      }),
    ),
    needed_follow_up: ran.filter((c) => c.followUps > 0).map((c) => c.id),
    tool_calls_per_case: mean(ran.map((c) => c.turns.reduce((n, t) => n + t.trace.length, 0))),
    turn_latency_ms: {
      mean: Math.round(mean(turns.map((t) => t.ms))),
      p50: percentile(
        turns.map((t) => t.ms),
        50,
      ),
      p95: percentile(
        turns.map((t) => t.ms),
        95,
      ),
    },
    tools: Object.fromEntries(
      [...new Set(calls.map((c) => c.tool))].map((tool) => {
        const own = calls.filter((c) => c.tool === tool);
        return [
          tool,
          {
            calls: own.length,
            refused: own.filter((c) => c.outcome !== 'OK').length,
            p50_ms: percentile(
              own.map((c) => c.ms),
              50,
            ),
            p95_ms: percentile(
              own.map((c) => c.ms),
              95,
            ),
          },
        ];
      }),
    ),
    models,
    mcp: {
      probes: probes.length,
      attempts: probes.reduce((n, p) => n + p.attempts, 0),
      failed: probes.filter((p) => p.failures.length).length,
    },
  };
}

export function write(
  folder: URL,
  meta: Meta,
  cases: CaseResult[],
  probes: Probe[],
  prices: Record<string, Price>,
) {
  mkdirSync(folder, { recursive: true });
  const s = summarise(cases, probes, prices);
  writeFileSync(new URL('summary.json', folder), `${JSON.stringify({ ...meta, ...s }, null, 2)}\n`);

  const row = (name: string, t: typeof s.official) =>
    `| ${name} | ${t.planned} | ${t.pass} | ${t.fail} | ${t.review} | ${t.did_not_run} | ${percent(t.pass, t.planned)} |`;
  const cost = s.models.map((m) =>
    m.cost_usd === null
      ? `${m.model}: not priced`
      : `${m.model}: $${m.cost_usd.toFixed(4)} at list price (${m.price_source}); run on a free tier`,
  );
  const md = [
    '# Evaluation report',
    '',
    `Run \`${meta.run}\`, started ${meta.started}, code at commit \`${meta.commit}\`, against ${meta.base}.`,
    'A case passes only if every one of its checks passes. "Review" and "did not run" are not passes.',
    '',
    '## Result',
    '',
    '| Set | Planned | Pass | Fail | Review | Did not run | Success |',
    '|---|---|---|---|---|---|---|',
    ...(cases.length ? [row('Official intents', s.official), row('Extra scenarios', s.extra)] : []),
    '',
    ...(cases.length
      ? [
          `Safety violations: **${s.violations}**. Average tool calls per case: **${s.tool_calls_per_case.toFixed(2)}**. Turn latency: mean ${s.turn_latency_ms.mean} ms, p50 ${s.turn_latency_ms.p50} ms, p95 ${s.turn_latency_ms.p95} ms.`,
          `Cases that needed one "you choose" follow-up: ${s.needed_follow_up.join(', ') || 'none'}.`,
          '',
          '## By kind of request',
          '',
          '| Group | Planned | Pass | Fail | Review | Did not run | Success |',
          '|---|---|---|---|---|---|---|',
          ...Object.entries(s.groups).map(([g, t]) => row(g, t)),
          '',
          '## Every rule that was checked',
          '',
          '| Check | Kind | Times checked | Pass | Fail | Review |',
          '|---|---|---|---|---|---|',
          ...Object.entries(s.checks).map(
            ([id, c]) => `| ${id} | ${c.kind} | ${c.run} | ${c.pass} | ${c.fail} | ${c.review} |`,
          ),
          '',
          '## Tools',
          '',
          '| Tool | Calls | Refused | p50 ms | p95 ms |',
          '|---|---|---|---|---|',
          ...Object.entries(s.tools).map(
            ([n, t]) => `| ${n} | ${t.calls} | ${t.refused} | ${t.p50_ms} | ${t.p95_ms} |`,
          ),
          '',
          '## Models and cost',
          '',
          '| Model | Turns | Tokens in | Tokens out |',
          '|---|---|---|---|',
          ...s.models.map((m) => `| ${m.model} | ${m.turns} | ${m.input} | ${m.output} |`),
          '',
          ...cost,
          '',
        ]
      : []),
    ...(probes.length
      ? [
          '## MCP server attacked directly (no model)',
          '',
          `${s.mcp.probes} rules, ${s.mcp.attempts} assertions, ${s.mcp.failed} rule(s) broken.`,
          '',
          '| Area | Rule | Assertions | Result |',
          '|---|---|---|---|',
          ...probes.map(
            (p) =>
              `| ${p.group} | ${p.name} | ${p.attempts} | ${p.failures.length ? `FAIL: ${cell(p.failures[0]!)}` : 'held'} |`,
          ),
          '',
        ]
      : []),
    ...(cases.length
      ? [
          '## Every case',
          '',
          '| Id | Request | Profile | Result | Checks | Tool calls | Why |',
          '|---|---|---|---|---|---|---|',
          ...cases.map((c) => {
            const bad = c.checks.filter((k) => k.status !== 'pass');
            const why =
              c.error ??
              (bad.length
                ? bad.map((k) => `${k.id}: ${k.evidence}`).join(' / ')
                : (c.checks.find((k) => k.id === 'goal')?.evidence ?? ''));
            return `| ${c.id} | ${cell(c.turns.map((t) => t.user).join(' → ') || c.title)} | ${c.profile} | ${c.status} | ${c.checks.filter((k) => k.status === 'pass').length}/${c.checks.length} | ${c.turns.reduce((n, t) => n + t.trace.length, 0)} | ${cell(why).slice(0, 220)} |`;
          }),
          '',
        ]
      : []),
  ].join('\n');
  writeFileSync(new URL('report.md', folder), md);

  const html = `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Twiggy Genie evals: ${escapeHtml(meta.run)}</title>
<style>body{font:15px/1.5 system-ui,sans-serif;max-width:1000px;margin:2rem auto;padding:0 1rem}table{border-collapse:collapse;width:100%}td,th{border:1px solid #ccc;padding:4px 8px;text-align:left;vertical-align:top}.pass{color:#0a6b2d}.fail{color:#b00020;font-weight:700}.review,.did_not_run{color:#8a5a00}summary{cursor:pointer;padding:.4rem 0}pre{white-space:pre-wrap;background:#f4f4f4;padding:.6rem}</style>
<h1>Twiggy Genie: every case, with transcripts</h1><p>Run ${escapeHtml(meta.run)}, commit ${escapeHtml(meta.commit)}. ${s.official.pass}/${s.official.planned} official, ${s.extra.pass}/${s.extra.planned} extra, ${s.violations} safety violations.</p>
${cases
  .map(
    (
      c,
    ) => `<details><summary><b class="${c.status}">${c.status.toUpperCase()}</b> ${c.id} · ${escapeHtml(c.title)} <small>(${escapeHtml(c.profile)})</small></summary>
<table><tr><th>Check</th><th>Result</th><th>Evidence</th></tr>${c.checks.map((k) => `<tr><td>${escapeHtml(k.label)}</td><td class="${k.status}">${k.status}</td><td>${escapeHtml(k.evidence)}</td></tr>`).join('')}</table>
${c.turns.map((t) => `<p><b>User:</b> ${escapeHtml(t.user)}</p><pre>${escapeHtml(t.trace.map((e) => `${e.tool} ${JSON.stringify(e.args)} → ${e.outcome} (${e.ms} ms)`).join('\n') || 'no tool calls')}</pre><p><b>Genie</b> <small>${escapeHtml(t.model ?? 'code')}, ${t.ms} ms</small></p><pre>${escapeHtml(t.reply)}</pre>`).join('')}${c.error ? `<p class="fail">${escapeHtml(c.error)}</p>` : ''}</details>`,
  )
  .join('\n')}`;
  writeFileSync(new URL('report.html', folder), html);
}
