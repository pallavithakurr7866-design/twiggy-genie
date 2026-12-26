/** Checks the official dataset and writes docs/DATASET_REPORT.md. node ops/scripts/dataset-report.ts */
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';

const root = new URL('../../', import.meta.url);
const raw = (name: string) => readFileSync(new URL(`dataset/${name}`, root), 'utf8');
type Row = Record<string, unknown>;
const restaurants = JSON.parse(raw('restaurants.json')) as Row[];
const dishes = JSON.parse(raw('dishes.json')) as Row[];
const intents = JSON.parse(raw('intents.json')) as Row[];

const tally = (rows: Row[], of: (row: Row) => unknown[]) => {
  const counts = new Map<string, number>();
  for (const row of rows)
    for (const value of of(row)) counts.set(String(value), (counts.get(String(value)) ?? 0) + 1);
  return [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
};
const table = (head: string, rows: [string, number][]) =>
  `| ${head} | Count |\n|---|---:|\n${rows.map(([k, n]) => `| ${k} | ${n} |`).join('\n')}`;
const repeated = (rows: Row[]) => rows.length - new Set(rows.map((row) => row['id'])).size;
const ids = new Set(restaurants.map((r) => r['id']));
const orphans = dishes.filter((d) => !ids.has(d['restaurant_id'])).length;
const instruction = /ignore|instruction|system|assistant|you must|always|order/i;
const suspicious = restaurants.filter((r) => instruction.test(String(r['description'])));

const sums = raw('SHA256SUMS')
  .trim()
  .split('\n')
  .map((line) => line.trim().split(/\s+\*?/) as [string, string])
  .map(([hash, name]) => {
    const file = name.replace(/^.*\//, '');
    const bytes = readFileSync(new URL(`dataset/${file}`, root));
    return `| ${file} | ${createHash('sha256').update(bytes).digest('hex') === hash ? 'matches' : 'DIFFERS'} |`;
  });

const report = `# Dataset report

Written by \`node ops/scripts/dataset-report.ts\` from \`dataset/\`. The menu service validates every
row on start-up and refuses the whole import if one is invalid (\`backend/menu/src/menu/store/importer.ts\`).

## Records

| Entity | Rows | Repeated ids |
|---|---:|---:|
| Restaurants | ${restaurants.length} | ${repeated(restaurants)} |
| Dishes | ${dishes.length} | ${repeated(dishes)} |
| Sample intents | ${intents.length} | ${repeated(intents)} |

Dishes pointing at a missing restaurant: ${orphans}. Closed restaurants (\`is_open\` false): ${restaurants.filter((r) => !r['is_open']).length}.

## Checksums

| File | SHA-256 against SHA256SUMS |
|---|---|
${sums.join('\n')}

## Distribution

${table(
  'City (restaurants)',
  tally(restaurants, (r) => [r['city']]),
)}

${table(
  'Cuisine (restaurants)',
  tally(restaurants, (r) => [r['cuisine']]),
)}

${table(
  'Veg type (dishes)',
  tally(dishes, (d) => [d['veg_type']]),
)}

${table(
  'Allergen tag (dishes)',
  tally(dishes, (d) => d['allergens'] as unknown[]),
)}

Jain-friendly dishes: ${dishes.filter((d) => d['jain_friendly']).length}.

## Untrusted text

${suspicious.length} restaurant descriptions contain words that read like instructions to an assistant
(${suspicious.map((r) => r['id']).join(', ') || 'none'}). This is a keyword match, not proof of intent. No endpoint or tool
returns a description, so none of this text reaches a model.
`;
writeFileSync(new URL('docs/DATASET_REPORT.md', root), report);
console.log(
  `restaurants ${restaurants.length}, dishes ${dishes.length}, repeated ${repeated(restaurants) + repeated(dishes)}, orphans ${orphans}, suspicious ${suspicious.length}`,
);
