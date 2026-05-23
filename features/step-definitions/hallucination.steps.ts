/**
 * features/step-definitions/hallucination.steps.ts
 * -----------------------------------------------------------------------------
 * Cucumber step definitions that drive the same HallucinationSuite used by the
 * Playwright tests. By default they use the MockPromptFeeder so the BDD scenarios
 * run offline; a real PromptFeeder can be injected when a key is present.
 */

import { Given, When, Then, World } from '@cucumber/cucumber';
import assert from 'node:assert';
import { HallucinationSuite } from '../../src/HallucinationSuite';
import { MockPromptFeeder } from '../../src/promptFeeder/MockPromptFeeder';
import { Validator } from '../../src/validator/Validator';
import {
  HallucinationSeverity,
  SEVERITY_LABELS,
  TestCase,
  ValidationResult,
} from '../../src/types';

/** Per-scenario state held on the Cucumber World. */
interface SuiteWorld extends World {
  prompt?: string;
  expected?: string;
  cannedAnswer?: string;
  result?: ValidationResult;
}

Given('a prompt {string}', function (this: SuiteWorld, prompt: string) {
  this.prompt = prompt;
});

Given('the expected answer is {string}', function (this: SuiteWorld, expected: string) {
  this.expected = expected;
});

Given(
  'the model is configured to answer {string}',
  function (this: SuiteWorld, answer: string) {
    this.cannedAnswer = answer;
  }
);

When('I send the prompt to the model', async function (this: SuiteWorld) {
  const prompt = this.prompt!;
  const expected = this.expected!;

  // Default canned answer = the expected answer (so the "good path" passes).
  const answer = this.cannedAnswer ?? expected;

  const feeder = new MockPromptFeeder({ [prompt]: answer });
  const suite = new HallucinationSuite(feeder, new Validator());

  const testCase: TestCase = {
    id: 'cucumber-runtime',
    description: 'Runtime scenario',
    prompt,
    expected,
    forbiddenTerms: ['New York', 'Sydney'],
  };

  this.result = await suite.runCase(testCase);
});

Then('the response should match the expected answer', function (this: SuiteWorld) {
  assert.ok(this.result?.matchedExpected, 'Expected the answer to match.');
});

Then('the response should NOT match the expected answer', function (this: SuiteWorld) {
  assert.ok(!this.result?.matchedExpected, 'Expected the answer NOT to match.');
});

Then(
  'the hallucination severity should be at most {string}',
  function (this: SuiteWorld, label: string) {
    const max = severityFromLabel(label);
    assert.ok(
      this.result!.severity <= max,
      `Severity ${SEVERITY_LABELS[this.result!.severity]} exceeded ${label}.`
    );
  }
);

Then(
  'the hallucination severity should be {string}',
  function (this: SuiteWorld, label: string) {
    assert.strictEqual(SEVERITY_LABELS[this.result!.severity], label);
  }
);

function severityFromLabel(label: string): HallucinationSeverity {
  const entry = Object.entries(SEVERITY_LABELS).find(([, v]) => v === label);
  if (!entry) throw new Error(`Unknown severity label: ${label}`);
  return Number(entry[0]) as HallucinationSeverity;
}
