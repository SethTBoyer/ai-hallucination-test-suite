/**
 * reporter/Reporter.ts
 * -----------------------------------------------------------------------------
 * Aggregates ValidationResults into a SuiteReport, prints a readable colored
 * console summary, and writes a machine-readable JSON file for CI / dashboards.
 */

import * as fs from 'fs';
import * as path from 'path';
import {
  LLMProvider,
  SEVERITY_LABELS,
  SuiteReport,
  ValidationResult,
} from '../types';

// Minimal ANSI color helpers (no dependency needed).
const c = {
  reset: '\x1b[0m',
  bold: '\x1b[1m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  red: '\x1b[31m',
  gray: '\x1b[90m',
  cyan: '\x1b[36m',
};

export class Reporter {
  /** Build the aggregate report object from individual results. */
  build(
    results: ValidationResult[],
    meta: { provider: LLMProvider; model: string }
  ): SuiteReport {
    const severityBreakdown: Record<string, number> = {
      NONE: 0,
      MINOR: 0,
      MODERATE: 0,
      SEVERE: 0,
    };
    for (const r of results) {
      severityBreakdown[SEVERITY_LABELS[r.severity]]++;
    }

    return {
      generatedAt: new Date().toISOString(),
      provider: meta.provider,
      model: meta.model,
      total: results.length,
      passed: results.filter((r) => r.passed).length,
      failed: results.filter((r) => !r.passed).length,
      severityBreakdown,
      results,
    };
  }

  /** Pretty-print the report to the console. */
  printConsole(report: SuiteReport): void {
    console.log(`\n${c.bold}${c.cyan}AI Hallucination Detection Report${c.reset}`);
    console.log(
      `${c.gray}${report.provider} / ${report.model} — ${report.generatedAt}${c.reset}\n`
    );

    for (const r of report.results) {
      const color = this.severityColor(SEVERITY_LABELS[r.severity]);
      const status = r.passed ? `${c.green}PASS${c.reset}` : `${c.red}FAIL${c.reset}`;
      console.log(`${status}  [${r.testCaseId}] ${r.prompt}`);
      console.log(`  expected : ${r.expected}`);
      console.log(`  actual   : ${this.truncate(r.actual, 100)}`);
      console.log(
        `  severity : ${color}${SEVERITY_LABELS[r.severity]} (${r.severity})${c.reset}`
      );
      console.log(`  reason   : ${c.gray}${r.reasoning}${c.reset}\n`);
    }

    const passRate =
      report.total === 0 ? 0 : Math.round((report.passed / report.total) * 100);
    console.log(`${c.bold}Summary${c.reset}`);
    console.log(`  Total : ${report.total}`);
    console.log(`  ${c.green}Passed: ${report.passed}${c.reset}`);
    console.log(`  ${c.red}Failed: ${report.failed}${c.reset}`);
    console.log(`  Pass rate: ${passRate}%`);
    console.log(
      `  Severity: NONE=${report.severityBreakdown.NONE} ` +
        `MINOR=${report.severityBreakdown.MINOR} ` +
        `MODERATE=${report.severityBreakdown.MODERATE} ` +
        `SEVERE=${report.severityBreakdown.SEVERE}\n`
    );
  }

  /** Write the report as JSON. Returns the path written. */
  writeJson(report: SuiteReport, outDir = 'reports'): string {
    fs.mkdirSync(outDir, { recursive: true });
    const file = path.join(outDir, `report-${Date.now()}.json`);
    fs.writeFileSync(file, JSON.stringify(report, null, 2), 'utf-8');
    // Also write a stable "latest" file for CI to pick up.
    fs.writeFileSync(
      path.join(outDir, 'latest.json'),
      JSON.stringify(report, null, 2),
      'utf-8'
    );
    return file;
  }

  private severityColor(label: string): string {
    switch (label) {
      case 'NONE':
        return c.green;
      case 'MINOR':
        return c.yellow;
      case 'MODERATE':
        return c.yellow;
      case 'SEVERE':
        return c.red;
      default:
        return c.reset;
    }
  }

  private truncate(s: string, n: number): string {
    return s.length > n ? `${s.slice(0, n)}…` : s;
  }
}
