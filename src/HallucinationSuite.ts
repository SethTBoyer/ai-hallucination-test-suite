/**
 * HallucinationSuite.ts
 * -----------------------------------------------------------------------------
 * High-level orchestrator that wires the four components together:
 *
 *   PromptFeeder  ->  Validator  ->  HallucinationScorer  ->  Reporter
 *
 * Consumers (Playwright tests, Cucumber steps, CLI scripts) only need to talk
 * to this class. It accepts any feeder implementing FeederLike, so a real API
 * feeder or the MockPromptFeeder can be injected.
 */

import { FeederLike } from './promptFeeder/MockPromptFeeder';
import { Validator } from './validator/Validator';
import { Reporter } from './reporter/Reporter';
import { SuiteReport, TestCase, ValidationResult } from './types';

export class HallucinationSuite {
  private readonly validator: Validator;
  private readonly reporter = new Reporter();

  constructor(
    private readonly feeder: FeederLike,
    validator?: Validator
  ) {
    this.validator = validator ?? new Validator();
  }

  /** Run a single test case end-to-end. */
  async runCase(testCase: TestCase): Promise<ValidationResult> {
    const response = await this.feeder.send(testCase.prompt);
    return this.validator.validate(testCase, response);
  }

  /** Run many test cases and build a full report (no I/O side effects). */
  async run(testCases: TestCase[]): Promise<SuiteReport> {
    const results: ValidationResult[] = [];
    for (const tc of testCases) {
      results.push(await this.runCase(tc));
    }
    // Derive provider/model labels from the first response if available.
    const first = await this.feeder.send(testCases[0]?.prompt ?? 'ping');
    return this.reporter.build(results, {
      provider: first.provider,
      model: first.model,
    });
  }

  /** Run, print to console, and persist JSON. Returns the report. */
  async runAndReport(testCases: TestCase[], outDir = 'reports'): Promise<SuiteReport> {
    const report = await this.run(testCases);
    this.reporter.printConsole(report);
    const file = this.reporter.writeJson(report, outDir);
    console.log(`JSON report written to: ${file}\n`);
    return report;
  }
}
