const words = (text: string): string[] => text.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];

/** Words that describe the request, not the food. */
const FILLER = new Set(['a', 'an', 'the', 'and', 'or', 'with', 'from', 'some', 'food', 'dish']);

/** True when every word asked for starts a word in the text, so "dosas" still finds "Dosa". */
export function matchesQuery(query: string | undefined, text: string): boolean {
  const wanted = words(query ?? '').filter((word) => !FILLER.has(word));
  const have = words(text);
  return wanted.every((word) => {
    const singular = word.length > 3 ? word.replace(/s$/, '') : word;
    return /^\d+$/.test(word)
      ? have.includes(word)
      : have.some((candidate) => candidate.startsWith(singular));
  });
}
