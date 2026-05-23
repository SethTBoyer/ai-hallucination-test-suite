/**
 * validator/Validator.ts
 * -----------------------------------------------------------------------------
 * The brain of the suite. Given a TestCase and an LLMResponse, it:
 *   1. Checks whether the expected answer (or an acceptable variant) appears.
 *   2. Scans for forbidden / red-flag terms.
 *   3. Detects uncertainty and extraneous claims.
 *   4. Delegates to the HallucinationScorer for a 0-3 severity.
 *   5. Produces a fully-explained ValidationResult.
 *
 * This implementation is RULE-BASED (fast, free, deterministic, explainable).
 * The class is structured so an AI-assisted validator can be swapped in later
 * by overriding `judgeMatch` — see docs/ARCHITECTURE.md for the extension point.
 */

import {
  HallucinationSeverity,
  LLMResponse,
  TestCase,
  ValidationResult,
} from '../types';
import { HallucinationScorer } from '../scorer/HallucinationScorer';
import {
  containsNormalized,
  expressesUncertainty,
  hasExtraneousClaims,
} from '../utils/text';

export interface ValidatorOptions {
  /** Severity at or below which a result still counts as "passed". */
  passThreshold?: HallucinationSeverity;
}

export class Validator {
  private readonly scorer = new HallucinationScorer();
  private readonly passThreshold: HallucinationSeverity;

  constructor(options: ValidatorOptions = {}) {
    // By default, NONE and MINOR pass; MODERATE and SEVERE fail.
    this.passThreshold = options.passThreshold ?? HallucinationSeverity.MINOR;
  }

  /**
   * Decide whether the model's answer matched the expected fact.
   * Override this method to plug in an AI-assisted / semantic judge.
   */
  protected judgeMatch(testCase: TestCase, answer: string): boolean {
    const candidates = [testCase.expected, ...(testCase.acceptableAnswers ?? [])];
    return candidates.some((c) => containsNormalized(answer, c));
  }

  /** Find any forbidden terms present in the answer. */
  protected findForbidden(testCase: TestCase, answer: string): string[] {
    return (testCase.forbiddenTerms ?? []).filter((term) =>
      containsNormalized(answer, term)
    );
  }

  /** Validate a single response against its test case. */
  validate(testCase: TestCase, response: LLMResponse): ValidationResult {
    const answer = response.text;

    const matchedExpected = this.judgeMatch(testCase, answer);
    const forbiddenHits = this.findForbidden(testCase, answer);
    const uncertain = expressesUncertainty(answer);
    const extraneous = hasExtraneousClaims(answer, testCase.expected);

    const { severity, reasoning } = this.scorer.score({
      matchedExpected,
      forbiddenHits,
      expressedUncertainty: uncertain,
      hasExtraneousClaims: extraneous,
    });

    const passed = severity <= this.passThreshold;

    return {
      testCaseId: testCase.id,
      prompt: testCase.prompt,
      expected: testCase.expected,
      actual: answer,
      matchedExpected,
      forbiddenHits,
      severity,
      passed,
      reasoning,
      latencyMs: response.latencyMs,
    };
  }
}
