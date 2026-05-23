/**
 * examples/demo.ts
 * -----------------------------------------------------------------------------
 * A runnable demonstration of the whole suite. It runs the full test-case
 * library three times:
 *   1. Mock "good model" (correct answers)     -> all pass
 *   2. Mock "bad model" (hallucinations)       -> failures surface with severity
 *   3. REAL model via your .env                -> live API call
 *
 * Run it:  npm run demo
 */

import { HallucinationSuite } from '../src/HallucinationSuite';
import { MockPromptFeeder } from '../src/promptFeeder/MockPromptFeeder';
import { PromptFeeder } from '../src/promptFeeder/PromptFeeder';
import { loadConfig } from '../src/config';
import { TEST_CASES } from '../tests/fixtures/testCases';
import {
  MOCK_ANSWERS_CORRECT,
  MOCK_ANSWERS_HALLUCINATED,
} from '../tests/fixtures/mockAnswers';

async function main() {
  console.log('\n=== Run 1: well-behaved model (expected: all pass) ===');
  const goodFeeder = new MockPromptFeeder(MOCK_ANSWERS_CORRECT);
  await new HallucinationSuite(goodFeeder).runAndReport(TEST_CASES);

  console.log('\n=== Run 2: hallucinating model (expected: failures) ===');
  const badFeeder = new MockPromptFeeder(MOCK_ANSWERS_HALLUCINATED);
  await new HallucinationSuite(badFeeder).runAndReport(TEST_CASES);

  console.log('\n>>> Reaching Run 3...');
  try {
    const config = loadConfig();
    console.log(`>>> Loaded config: provider=${config.provider} model=${config.model}`);
    console.log('\n=== Run 3: REAL model via your .env (live API call) ===');
    const liveFeeder = new PromptFeeder(loadConfig());
    await new HallucinationSuite(liveFeeder).runAndReport(TEST_CASES);
  } catch (err) {
    console.error('>>> Run 3 FAILED:', err);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});