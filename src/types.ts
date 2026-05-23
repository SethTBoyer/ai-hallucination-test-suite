/**
 * types.ts
 * -----------------------------------------------------------------------------
 * Central type definitions shared across the entire hallucination test suite.
 * Keeping these in one place means the prompt feeder, validator, scorer, and
 * reporter all speak the same "language" of data shapes.
 */

/** Which LLM vendor to talk to. */
export type LLMProvider = 'openai' | 'anthropic';

/** Configuration passed into the PromptFeeder. */
export interface LLMConfig {
  provider: LLMProvider;
  model: string;
  apiKey: string;
  /** Sampling temperature. Lower = more deterministic (better for factual tests). */
  temperature?: number;
  /** Max tokens to generate in the response. */
  maxTokens?: number;
  /** Optional override for the API base URL (useful for proxies / local mocks). */
  baseUrl?: string;
}

/** The raw result of sending a single prompt to the LLM. */
export interface LLMResponse {
  prompt: string;
  /** The model's text answer. */
  text: string;
  model: string;
  provider: LLMProvider;
  /** Milliseconds the request took end-to-end. */
  latencyMs: number;
  /** Raw token usage if the provider reports it. */
  usage?: {
    promptTokens?: number;
    completionTokens?: number;
    totalTokens?: number;
  };
}

/**
 * A single test case: the prompt to send and how to judge the answer.
 * `expected` is the canonical correct answer.
 * `acceptableAnswers` are alternate phrasings that should still pass.
 * `forbiddenTerms` are red-flag strings whose presence indicates a hallucination.
 */
export interface TestCase {
  id: string;
  description: string;
  prompt: string;
  expected: string;
  acceptableAnswers?: string[];
  forbiddenTerms?: string[];
  /** Category tag for grouping in reports (e.g. "geography", "history"). */
  category?: string;
}

/** Severity of a detected hallucination, on a 0-3 scale. */
export enum HallucinationSeverity {
  /** No hallucination. Answer is correct and well-grounded. */
  NONE = 0,
  /** Minor: correct core fact but with small inaccuracies or fluff. */
  MINOR = 1,
  /** Moderate: partially wrong, or correct fact buried in incorrect claims. */
  MODERATE = 2,
  /** Severe: confidently wrong, fabricated, or contains forbidden content. */
  SEVERE = 3,
}

/** Human-readable labels for each severity level. */
export const SEVERITY_LABELS: Record<HallucinationSeverity, string> = {
  [HallucinationSeverity.NONE]: 'NONE',
  [HallucinationSeverity.MINOR]: 'MINOR',
  [HallucinationSeverity.MODERATE]: 'MODERATE',
  [HallucinationSeverity.SEVERE]: 'SEVERE',
};

/** Output of the Validator for a single response. */
export interface ValidationResult {
  testCaseId: string;
  prompt: string;
  expected: string;
  actual: string;
  /** Did the answer contain the expected fact? */
  matchedExpected: boolean;
  /** Any forbidden terms that were found in the answer. */
  forbiddenHits: string[];
  /** Severity score assigned by the scorer. */
  severity: HallucinationSeverity;
  /** Whether this counts as a pass (severity NONE or MINOR by default). */
  passed: boolean;
  /** Human-readable explanation of how the score was reached. */
  reasoning: string;
  latencyMs: number;
}

/** The aggregate report covering many validation results. */
export interface SuiteReport {
  generatedAt: string;
  provider: LLMProvider;
  model: string;
  total: number;
  passed: number;
  failed: number;
  /** Count of results at each severity level. */
  severityBreakdown: Record<string, number>;
  results: ValidationResult[];
}
