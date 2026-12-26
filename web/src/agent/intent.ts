/**
 * What code reads from a message without asking a model: a clear yes or no to a question we
 * asked, allergies mentioned in passing, and whether the user writes in Hinglish.
 */
import { type Allergen, normaliseAllergens } from '@twiggy/contracts';

const YES = new Set([
  'yes',
  'y',
  'yep',
  'yeah',
  'yup',
  'sure',
  'ok',
  'okay',
  'confirm',
  'confirmed',
  'confirm order',
  'confirm it',
  'go ahead',
  'do it',
  'proceed',
  'place it',
  'place order',
  'place the order',
  'order it',
  'order now',
  'please',
  'approve',
  'approved',
  'i approve',
  'i confirm',
  'sounds good',
  'looks good',
  'perfect',
  'haan',
  'han',
  'ha',
  'ji',
  'ji haan',
  'haan ji',
  'theek hai',
  'thik hai',
  'sahi hai',
  'kar do',
  'order kar do',
  'haan kar do',
  'bhej do',
  'manga do',
  'yes please',
  'place it please',
  'yes place it',
  'yes place the order',
  'yes confirm',
  'yes go ahead',
  'ok place it',
  'haan order kar do',
  'chalega',
  'ho jaye',
]);
const NO = new Set([
  'no',
  'n',
  'nope',
  'no thanks',
  'cancel',
  'cancel it',
  'stop',
  'dont',
  'do not',
  'not now',
  'dont order',
  'dont place it',
  'leave it',
  'never mind',
  'nahi',
  'nahin',
  'mat karo',
  'rehne do',
  'ruko',
  'no dont',
]);

const plain = (text: string) =>
  text
    .toLowerCase()
    .replace(/['’]/g, '')
    .replace(/[^a-z\s,.!]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

/** Every clause must be agreement. "yes but make it two" is not a yes. */
export function readAnswer(message: string): 'yes' | 'no' | 'other' {
  // A question, a number or a very long reply is something to think about, not consent.
  if (/[?0-9]/.test(message) || message.length > 60) return 'other';
  const clauses = plain(message)
    .split(/[,.!]+/)
    .map((clause) => clause.trim())
    .filter(Boolean);
  if (clauses.length === 0) return 'other';
  if (clauses.every((clause) => YES.has(clause))) return 'yes';
  if (clauses.some((clause) => NO.has(clause)) && clauses.every((c) => NO.has(c))) return 'no';
  return 'other';
}

const PATTERNS = [
  /(?:allergic|allergy|allergies|intolerant)\s+(?:to|of)\s+([a-z ,&]+)/g,
  /([a-z]+(?: nut)?)\s+(?:allergy|allergies|intolerance)/g,
  /\b(?:no|without|avoid|free of)\s+([a-z ]+)/g,
  /([a-z]+)[\s-]free\b/g,
  /([a-z]+(?: nut)?)\s+se\s+(?:allergy|allergic)/g,
  /([a-z]+)\s+(?:nahi|nahin|mat)\s+(?:chahiye|daalna|dalna|hona)/g,
];

export function mentionedAllergens(message: string): Allergen[] {
  const text = message.toLowerCase();
  const found = new Set<Allergen>();
  for (const pattern of PATTERNS)
    for (const match of text.matchAll(pattern)) {
      const words = (match[1] ?? '').split(/[^a-z]+/).filter(Boolean);
      const pairs = words.slice(1).map((word, index) => `${words[index]} ${word}`);
      for (const candidate of [...words, ...pairs])
        for (const allergen of normaliseAllergens([candidate]).known) found.add(allergen);
    }
  return [...found];
}

const HINDI =
  /[\u0900-\u097F]|\b(hai|hain|mujhe|chahiye|kuch|karo|kardo|kar do|khana|khaana|wala|wali|nahi|haan|bhai|accha|jaldi|teekha|manga|mangao|bhej|do plate|aur|se)\b/i;

export const isHinglish = (message: string): boolean => HINDI.test(message);

/** Decided here: asking a model to "match the user" makes some of them drift into Hinglish. */
export function replyLanguage(message: string): 'English' | 'Hinglish' | 'Hindi' {
  if (/[\u0900-\u097F]/.test(message)) return 'Hindi';
  return isHinglish(message) ? 'Hinglish' : 'English';
}

// Words that say the person wants food without saying which. Meals, tastes, dishes and
// numbers are left out on purpose: any of them is enough to start searching.
const EMPTY_WORDS = new Set(
  `a an the i im am me my we us please pls hey hi hello can could would you u get order want need
  give some something anything whatever nice good great tasty yummy food to eat hungry starving
  so very really just now feel feeling like for is
  kuch accha acha achha badhiya khana khaana mangao mangwao mangwa mujhe chahiye bhook lagi hai
  bhai yaar`.split(/\s+/),
);

export function isVague(message: string): boolean {
  const words = message
    .toLowerCase()
    .replace(/['’]/g, '')
    .split(/[^\p{L}\p{M}\p{N}]+/u)
    .filter(Boolean);
  return words.length > 0 && words.every((word) => EMPTY_WORDS.has(word));
}
