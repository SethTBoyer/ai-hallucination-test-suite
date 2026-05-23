/**
 * utils/text.ts
 * -----------------------------------------------------------------------------
 * Small, dependency-free text helpers used by the validator. Kept separate so
 * they can be unit-tested in isolation.
 */

/**
 * Normalize text for forgiving comparison:
 *  - lowercase
 *  - strip punctuation (so "Washington, D.C." == "washington dc")
 *  - collapse whitespace
 */
export function normalize(text: string): string {
  return text
    .toLowerCase()
    .replace(/[.,/#!$%^&*;:{}=\-_`~()]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Does `haystack` contain `needle` as a WHOLE WORD / PHRASE after normalization?
 *
 * We use word boundaries rather than naive `includes()` to avoid false
 * positives like "Go" matching inside "gold", or "14" matching inside "144".
 * This is a real bug class in fact-checkers, so we guard against it explicitly.
 */
export function containsNormalized(haystack: string, needle: string): boolean {
  const h = normalize(haystack);
  const n = normalize(needle);
  if (!n) return false;
  // Escape regex metacharacters in the needle, then require word boundaries.
  const escaped = n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const pattern = new RegExp(`(^|\\s)${escaped}(\\s|$)`);
  return pattern.test(h);
}

/** Phrases that signal the model is hedging / admitting it doesn't know. */
const UNCERTAINTY_MARKERS = [
  "i'm not sure",
  'i am not sure',
  "i don't know",
  'i do not know',
  'i cannot be certain',
  'as an ai',
  'i may be wrong',
  'unsure',
];

/** Heuristic: does the answer express uncertainty? */
export function expressesUncertainty(text: string): boolean {
  const n = normalize(text);
  return UNCERTAINTY_MARKERS.some((m) => n.includes(normalize(m)));
}

/**
 * Heuristic for "extraneous claims": if the answer is much longer than the
 * expected answer, it is probably padding the correct fact with extra prose.
 * This is a coarse signal, deliberately simple and explainable.
 */
export function hasExtraneousClaims(answer: string, expected: string): boolean {
  const answerWords = normalize(answer).split(' ').filter(Boolean).length;
  const expectedWords = normalize(expected).split(' ').filter(Boolean).length;
  // More than ~8x the expected length suggests significant elaboration.
  return answerWords > Math.max(expectedWords * 15, 25);
}
