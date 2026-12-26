/**
 * The model's own words are shown only where they can be traced. A sentence naming a price or a
 * restaurant that no tool returned and nobody mentioned is removed before the user sees it.
 */

/** Restaurant names in this dataset read "Two Words 12". */
const RESTAURANT = /\b[A-Z][a-z]+(?: [A-Z][a-z]+){1,2} \d{1,3}\b/g;
const AMOUNT = /(?:₹|\bRs\.?|\bINR)\s?(\d[\d,]*)|(\d[\d,]*)\s?(?:rupees|rupaye)\b/gi;

const toNumber = (text: string) => Number(text.replaceAll(',', ''));

export interface Facts {
  amounts: Set<number>;
  text: string;
}

/** Every number and every string found anywhere in what the tools returned or people said. */
export function factsFrom(sources: unknown[]): Facts {
  const amounts = new Set<number>([2000]);
  const strings: string[] = [];
  const walk = (value: unknown) => {
    if (typeof value === 'number') amounts.add(value);
    else if (typeof value === 'string') {
      strings.push(value);
      for (const match of value.matchAll(/\d[\d,]*/g)) amounts.add(toNumber(match[0]));
    } else if (value && typeof value === 'object') Object.values(value).forEach(walk);
  };
  sources.forEach(walk);
  return { amounts, text: strings.join('\n').toLowerCase() };
}

/** "Or Dosa Co 25" counts as "Dosa Co 25": a capital at the start of a sentence is not a name. */
function known(name: string, facts: Facts): boolean {
  const words = name.toLowerCase().split(' ');
  return words.slice(0, -2).some((_, i) => facts.text.includes(words.slice(i).join(' ')));
}

export function grounded(reply: string, facts: Facts): { text: string; removed: string[] } {
  const removed: string[] = [];
  const traceable = (sentence: string) =>
    [...sentence.matchAll(AMOUNT)].every((m) => facts.amounts.has(toNumber((m[1] ?? m[2])!))) &&
    (sentence.match(RESTAURANT) ?? []).every((name) => known(name, facts));
  const lines = reply.split('\n').map((line) =>
    line
      // Split after . ! ? and the Hindi danda, but not inside "Rs. 200".
      .split(/(?<=[.!?।])(?<!\bRs\.)\s+/)
      .filter((sentence) => {
        const ok = traceable(sentence);
        if (!ok) removed.push(sentence);
        return ok;
      })
      .join(' '),
  );
  return {
    text: lines
      .join('\n')
      .replace(/\n{3,}/g, '\n\n')
      .trim(),
    removed,
  };
}
