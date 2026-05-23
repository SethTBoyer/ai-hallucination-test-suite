# Architecture

## Data flow

```
TestCase ─▶ PromptFeeder ─▶ LLMResponse ─▶ Validator ─▶ Scorer ─▶ ValidationResult ─▶ Reporter
                │                              │            │
          (real or mock)              (matching +     (0–3 severity +
                                       forbidden +     reasoning)
                                       heuristics)
```

The `HallucinationSuite` class is the single entry point that wires these together. Every consumer (Playwright specs, Cucumber steps, the demo, your own scripts) talks only to the suite.

## Components

### PromptFeeder (`src/promptFeeder/`)
Normalizes OpenAI and Anthropic into one `send(prompt) -> LLMResponse` shape using native `fetch`. `MockPromptFeeder` implements the same `FeederLike` interface with canned answers, enabling deterministic offline tests and deliberate hallucination demos.

### Validator (`src/validator/Validator.ts`)
Rule-based by default and built for extension:

- `judgeMatch()` — decides whether the expected fact (or an acceptable variant) is present. **Override this to plug in semantic / AI-assisted judging** (e.g., embeddings similarity or an LLM-as-judge call).
- `findForbidden()` — detects red-flag terms.

Matching uses word-boundary regex (see `utils/text.ts`) so substrings like `Go` inside `gold` or `14` inside `144` don't produce false positives — a real and easy-to-miss bug class in fact-checkers.

### HallucinationScorer (`src/scorer/HallucinationScorer.ts`)
Pure function from signals → `{severity, reasoning}`. Priority order:

1. Forbidden term present → **SEVERE**
2. Wrong + confident → **SEVERE**
3. Wrong + admitted uncertainty → **MODERATE**
4. Correct + extraneous claims → **MINOR**
5. Correct + clean → **NONE**

Keeping it a pure function makes it trivial to unit-test and to swap for a learned scorer later.

### Reporter (`src/reporter/Reporter.ts`)
Builds the aggregate `SuiteReport`, prints a colorized console summary, and writes timestamped + `latest.json` reports for CI artifacts.

## Extension points

| I want to… | Do this |
|---|---|
| Add semantic matching | Subclass `Validator`, override `judgeMatch()` to call an embeddings API or LLM-as-judge. |
| Add a new provider | Add a `callX()` method in `PromptFeeder` and a branch in `send()`. |
| Change pass/fail policy | Pass `{ passThreshold }` to the `Validator` constructor. |
| New report format (HTML/CSV) | Add a method to `Reporter`; the `SuiteReport` object is format-agnostic. |
| Multi-model comparison | Instantiate multiple feeders, run the same `TEST_CASES`, diff the reports. |
