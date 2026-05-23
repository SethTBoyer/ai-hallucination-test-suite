/**
 * tests/e2e/liveLLM.spec.ts
 * -----------------------------------------------------------------------------
 * End-to-end test that hits a REAL LLM provider. It auto-skips when no API key
 * is configured, so CI stays green and contributors without keys aren't blocked.
 *
 * Run it with a key set:
 *   LLM_PROVIDER=anthropic ANTHROPIC_API_KEY=sk-... npx playwright test tests/e2e
 */

import { test, expect } from '@playwright/test';
import { loadConfig } from '../../src/config';
import { PromptFeeder } from '../../src/promptFeeder/PromptFeeder';
import { HallucinationSuite } from '../../src/HallucinationSuite';
import { CAPITAL_TEST_CASE } from '../fixtures/testCases';

const hasKey = !!(process.env.OPENAI_API_KEY || process.env.ANTHROPIC_API_KEY);

test.describe('Live LLM hallucination check', () => {
  test.skip(!hasKey, 'No LLM API key configured — skipping live test.');

  test('real model answers the capital question without hallucinating', async () => {
    const config = loadConfig();
    const feeder = new PromptFeeder(config);
    const suite = new HallucinationSuite(feeder);

    const result = await suite.runCase(CAPITAL_TEST_CASE);

    console.log('Live model answer:', result.actual);
    // A capable model should get this right; we assert it passes.
    expect(result.passed).toBe(true);
    expect(result.matchedExpected).toBe(true);
  });
});
