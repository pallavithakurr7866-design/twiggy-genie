import { describe, expect, it } from 'vitest';
import { factsFrom, grounded } from '../src/agent/grounding';
import { describe as weatherWord } from '../src/agent/weather';

const facts = factsFrom([
  { restaurants: [{ name: 'Dosa Co 25', dishes: [{ name: 'Kadai Paneer', price: 272 }] }] },
  'under 300 please',
]);

describe('what Genie is allowed to say', () => {
  it('keeps prices and places a tool returned or the user said', () => {
    const reply = 'Kadai Paneer at Dosa Co 25 is ₹272. That is under ₹300.';
    expect(grounded(reply, facts)).toEqual({ text: reply, removed: [] });
  });
  it('removes a sentence with an invented price', () => {
    const checked = grounded('Kadai Paneer is ₹272. The thali is only ₹99! Shall I add it?', facts);
    expect(checked.text).toBe('Kadai Paneer is ₹272. Shall I add it?');
    expect(checked.removed).toEqual(['The thali is only ₹99!']);
  });
  it('removes a sentence naming a restaurant that was never returned', () => {
    expect(grounded('Try Royal Kitchen 7 instead.\nOr Dosa Co 25.', facts).text).toBe(
      'Or Dosa Co 25.',
    );
  });
  it('reads rupees written in words', () => {
    expect(grounded('It costs 450 rupees.', facts).text).toBe('');
    expect(grounded('It costs Rs. 272 only.', facts).text).toBe('It costs Rs. 272 only.');
  });
});

describe('weather words', () => {
  it('names the weather simply', () => {
    expect([
      weatherWord(36, 0),
      weatherWord(15, 0),
      weatherWord(25, 3),
      weatherWord(25, 0),
    ]).toEqual(['hot', 'cool', 'raining', 'mild']);
  });
});
