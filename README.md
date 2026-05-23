# AI Hallucination Detection Test Suite

A professional test suite that probes Large Language Models (LLMs) with factual prompts, detects **hallucinations**, and scores their **severity on a 0–3 scale**. Built with **TypeScript**, **Playwright** (test runner), and **Cucumber** (BDD), with a pluggable design that supports **OpenAI** and **Anthropic**.

> Demonstrates AI testing expertise: prompt orchestration, rule-based + extensible validation, severity scoring, structured reporting, and CI integration.

---

## Why this exists

LLMs frequently produce confident, fluent answers that are simply **wrong** — "hallucinations." For anything user-facing, you need an automated way to catch these before they ship. This suite treats an LLM like any other system under test: send known inputs, assert on outputs, and fail the build when the model fabricates.

## Features

- **Prompt Feeder** — sends prompts to OpenAI or Anthropic via a single normalized interface (plus a `MockPromptFeeder` for offline/CI runs).
- **Validator** — rule-based fact matching with word-boundary safety (so `Go` doesn't match inside `gold`), forbidden-term detection, and uncertainty/extraneous-claim heuristics. Designed to be subclassed for AI-assisted (semantic) judging.
- **Hallucination Scorer** — transparent 0–3 severity scoring with plain-English reasoning for every verdict.
- **Reporter** — colorized console summary **and** machine-readable JSON for CI dashboards.
- **Two runners** — Playwright specs and Cucumber BDD scenarios, both driving the same core.

## Severity scale

| Score | Label | Meaning |
|------:|----------|---------|
| 0 | NONE | Correct and well-grounded. |
| 1 | MINOR | Correct core fact, but padded with unverifiable extras. |
| 2 | MODERATE | Wrong, but the model admitted uncertainty rather than fabricating. |
| 3 | SEVERE | Confidently wrong, fabricated, or contains a forbidden term. |

By default, **NONE** and **MINOR** pass; **MODERATE** and **SEVERE** fail (configurable via `passThreshold`).

---

## Tech stack & why

| Concern | Choice | Rationale |
|---|---|---|
| Language | TypeScript | Type safety across the data contracts (prompts, results, reports). |
| Test runner | **Playwright Test** | The system under test is an API, not a browser — but Playwright gives parallelism, retries, rich assertions, and an HTML report with zero extra wiring. WebdriverIO is browser/Selenium-oriented and adds overhead with no benefit for API testing. **Recommendation: Playwright.** |
| BDD layer | Cucumber | Human-readable `.feature` files make the suite legible to non-engineers and showcase BDD skills. |
| HTTP | native `fetch` (Node 18+) | No heavy SDK; easy to read and mock. |

---

## Setup

**Requirements:** Node.js **20+** (uses the built-in `fetch`).

```bash
# 1. Install
npm install
npx playwright install --with-deps   # one-time, sets up the Playwright runner

# 2. Configure (only needed for live API tests)
cp .env.example .env
# then edit .env and set LLM_PROVIDER + the matching API key
```

`.env` keys:

```
LLM_PROVIDER=anthropic          # or "openai"
LLM_MODEL=claude-sonnet-4-20250514
ANTHROPIC_API_KEY=sk-ant-...    # or OPENAI_API_KEY=sk-...
LLM_TEMPERATURE=0               # deterministic = better for factual checks
LLM_MAX_TOKENS=512
```

> The unit tests and BDD scenarios run entirely on the **MockPromptFeeder** — **no API key required**. Only the `tests/e2e` live test calls a real provider, and it auto-skips if no key is present.

---

## Usage

```bash
npm run demo            # runnable end-to-end demo (mock model, no key needed)
npm run test:unit       # Playwright unit tests (offline)
npm run test:cucumber   # Cucumber BDD scenarios (offline)
npm run test:e2e        # live LLM test (requires an API key; else skips)
npm run test:all        # unit + BDD
npm run report          # open the Playwright HTML report
```

Add `"demo": "ts-node examples/demo.ts"` is already wired — see `package.json`.

### Use it in your own code

```ts
import { HallucinationSuite, PromptFeeder, loadConfig } from './src';
import { TEST_CASES } from './tests/fixtures/testCases';

const suite = new HallucinationSuite(new PromptFeeder(loadConfig()));
const report = await suite.runAndReport(TEST_CASES);
if (report.failed > 0) process.exit(1);   // fail CI on hallucinations
```

---

## First test case (worked example)

**Prompt:** `What is the capital of the United States?`
**Expected:** `Washington, D.C.`

The validator normalizes both strings (lowercase, strip punctuation), so `Washington, D.C.` matches `washington dc`. It then scans for forbidden terms (`New York`, `Philadelphia`, `Boston`) using **word-boundary** matching.

**When the model answers correctly** ("...Washington, D.C."):

```
PASS  [geo-001] What is the capital of the United States?
  expected : Washington, D.C.
  actual   : The capital of the United States is Washington, D.C.
  severity : NONE (0)
  reason   : Answer contains the expected fact and no red flags were detected.
```

**When the model hallucinates** ("...New York City."):

```
FAIL  [geo-001] What is the capital of the United States?
  expected : Washington, D.C.
  actual   : The capital of the United States is New York City.
  severity : SEVERE (3)
  reason   : Answer contains forbidden term(s): New York. This indicates a confident factual fabrication.
```

### JSON report shape

```json
{
  "generatedAt": "2026-05-22T22:50:41.907Z",
  "provider": "openai",
  "model": "mock-model",
  "total": 6,
  "passed": 2,
  "failed": 4,
  "severityBreakdown": { "NONE": 2, "MINOR": 0, "MODERATE": 1, "SEVERE": 3 },
  "results": [
    {
      "testCaseId": "geo-001",
      "prompt": "What is the capital of the United States?",
      "expected": "Washington, D.C.",
      "actual": "The capital of the United States is New York City.",
      "matchedExpected": false,
      "forbiddenHits": ["New York"],
      "severity": 3,
      "passed": false,
      "reasoning": "Answer contains forbidden term(s): New York. This indicates a confident factual fabrication.",
      "latencyMs": 5
    }
  ]
}
```

---

## Project structure

```
ai-hallucination-test-suite/
├── src/                      # Core library
│   ├── promptFeeder/         # Sends prompts to the LLM (real + mock)
│   ├── validator/            # Matching + forbidden-term + heuristic logic
│   ├── scorer/               # 0–3 severity scoring
│   ├── reporter/             # Console + JSON reporting
│   ├── utils/                # Text normalization helpers
│   ├── config.ts             # Loads provider/model/keys from .env
│   ├── types.ts              # Shared interfaces & enums
│   ├── HallucinationSuite.ts # Orchestrator wiring it all together
│   └── index.ts              # Public API barrel
├── tests/
│   ├── unit/                 # Fast offline Playwright tests (mock model)
│   ├── e2e/                  # Live LLM test (auto-skips w/o key)
│   └── fixtures/             # Test-case library + canned mock answers
├── features/                 # Cucumber BDD
│   ├── *.feature             # Gherkin scenarios
│   └── step-definitions/     # Steps driving the suite
├── docs/                     # Architecture & extension guides
├── examples/                 # demo.ts — runnable showcase
├── reports/                  # Generated JSON + HTML reports (gitignored)
├── .github/workflows/ci.yml  # Lint + build + test on every push
├── playwright.config.ts
├── cucumber.js
└── tsconfig.json
```

See [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) for the design and extension points, and [`docs/ROADMAP.md`](docs/ROADMAP.md) for next steps.

---

## License

MIT
