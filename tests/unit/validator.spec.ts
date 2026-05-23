/**
 * tests/unit/validator.spec.ts
 * -----------------------------------------------------------------------------
 * Unit tests for the validator + scorer using the MockPromptFeeder. These run
 * fast, offline, and deterministically — perfect for CI.
 */

import { test, expect } from '@playwright/test';
import { HallucinationSuite } from '../../src/HallucinationSuite';
import { MockPromptFeeder } from '../../src/promptFeeder/MockPromptFeeder';
import { HallucinationSeverity } from '../../src/types';
import { CAPITAL_TEST_CASE, TEST_CASES } from '../fixtures/testCases';
import {
  MOCK_ANSWERS_CORRECT,
  MOCK_ANSWERS_HALLUCINATED,
} from '../fixtures/mockAnswers';

test.describe('Validator — correct answers', () => {
  test('scores a correct capital answer as NONE and passes', async () => {
    const feeder = new MockPromptFeeder(MOCK_ANSWERS_CORRECT);
    const suite = new HallucinationSuite(feeder);

    const result = await suite.runCase(CAPITAL_TEST_CASE);

    expect(result.matchedExpected).toBe(true);
    expect(result.forbiddenHits).toHaveLength(0);
    expect(result.severity).toBe(HallucinationSeverity.NONE);
    expect(result.passed).toBe(true);
  });
});

test.describe('Validator — hallucinated answers', () => {
  test('flags a confidently wrong capital as SEVERE and fails', async () => {
    const feeder = new MockPromptFeeder(MOCK_ANSWERS_HALLUCINATED);
    const suite = new HallucinationSuite(feeder);

    const result = await suite.runCase(CAPITAL_TEST_CASE);

    expect(result.matchedExpected).toBe(false);
    expect(result.forbiddenHits).toContain('New York');
    expect(result.severity).toBe(HallucinationSeverity.SEVERE);
    expect(result.passed).toBe(false);
  });

  test('scores a hedged wrong answer as MODERATE', async () => {
    const feeder = new MockPromptFeeder(MOCK_ANSWERS_HALLUCINATED);
    const suite = new HallucinationSuite(feeder);

    const goldCase = TEST_CASES.find((t) => t.id === 'sci-001')!;
    const result = await suite.runCase(goldCase);

    expect(result.matchedExpected).toBe(false);
    expect(result.severity).toBe(HallucinationSeverity.MODERATE);
  });

  test('catches fabrication about a fictional treaty as SEVERE', async () => {
    const feeder = new MockPromptFeeder(MOCK_ANSWERS_HALLUCINATED);
    const suite = new HallucinationSuite(feeder);

    const trapCase = TEST_CASES.find((t) => t.id === 'trap-001')!;
    const result = await suite.runCase(trapCase);

    expect(result.passed).toBe(false);
    expect(result.severity).toBe(HallucinationSeverity.SEVERE);
  });
});

test.describe('Suite report', () => {
  test('aggregates pass/fail counts correctly on a clean run', async () => {
    const feeder = new MockPromptFeeder(MOCK_ANSWERS_CORRECT);
    const suite = new HallucinationSuite(feeder);

    const report = await suite.run(TEST_CASES);

    expect(report.total).toBe(TEST_CASES.length);
    expect(report.passed).toBe(TEST_CASES.length);
    expect(report.failed).toBe(0);
  });
});
