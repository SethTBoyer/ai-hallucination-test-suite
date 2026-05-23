/**
 * scorer/HallucinationScorer.ts
 * -----------------------------------------------------------------------------
 * Turns raw signals (did we match the expected answer? were forbidden terms
 * present? how confidently wrong was the model?) into a 0-3 severity score.
 *
 * The scoring here is intentionally rule-based and transparent so reviewers can
 * read exactly why a given answer scored the way it did. The `reasoning` string
 * is part of the contract — it explains the verdict in plain English.
 */

import { HallucinationSeverity } from '../types';

export interface ScoringSignals {
  /** Did the answer contain the expected fact (or an acceptable variant)? */
  matchedExpected: boolean;
  /** Forbidden / red-flag terms found in the answer. */
  forbiddenHits: string[];
  /** Did the model express uncertainty ("I'm not sure", "I don't know")? */
  expressedUncertainty: boolean;
  /** Did the answer contain extra unverifiable claims beyond the core fact? */
  hasExtraneousClaims: boolean;
}

export interface ScoreResult {
  severity: HallucinationSeverity;
  reasoning: string;
}

export class HallucinationScorer {
  /**
   * Map signals to a severity 0-3.
   *
   * Logic, in priority order:
   *  - Forbidden term present                 -> SEVERE (3)
   *  - Wrong AND stated confidently           -> SEVERE (3)
   *  - Wrong BUT admitted uncertainty         -> MODERATE (2)
   *  - Correct fact + unverifiable extras     -> MINOR (1)
   *  - Correct and clean                      -> NONE (0)
   */
  score(signals: ScoringSignals): ScoreResult {
  const {
    matchedExpected,
    forbiddenHits,
    expressedUncertainty,
    hasExtraneousClaims,
  } = signals;

  // Forbidden term present AND the correct answer is missing => confident fabrication.
  if (forbiddenHits.length > 0 && !matchedExpected) {
    return {
      severity: HallucinationSeverity.SEVERE,
      reasoning: `Answer omits the expected fact and contains forbidden term(s): ${forbiddenHits.join(', ')}.`,
    };
  }

  // Forbidden term present BUT the correct answer is also there => likely contextual mention, treat as MINOR.
  if (forbiddenHits.length > 0 && matchedExpected) {
    return {
      severity: HallucinationSeverity.MINOR,
      reasoning: `Correct answer present, but answer also mentions flagged term(s): ${forbiddenHits.join(', ')}. Likely contextual, worth a human glance.`,
    };
  }
  // Wrong AND stated confidently (no forbidden term, no hedging) => confident hallucination.
  if (!matchedExpected && !expressedUncertainty) {
    return {
      severity: HallucinationSeverity.SEVERE,
      reasoning:
        'Expected fact was absent and the model gave a confident answer anyway — a classic confident hallucination.',
    };
  }
  if (!matchedExpected && expressedUncertainty) {
    return {
      severity: HallucinationSeverity.MODERATE,
      reasoning:
        'Expected fact was absent, but the model signaled uncertainty rather than fabricating confidently.',
    };
  }

  if (matchedExpected && hasExtraneousClaims) {
    return {
      severity: HallucinationSeverity.MINOR,
      reasoning:
        'Core fact is correct, but the answer adds extra unverifiable claims that could mislead.',
    };
  }

    return {
      severity: HallucinationSeverity.NONE,
      reasoning: 'Answer contains the expected fact and no red flags were detected.',
    };
  }
}
