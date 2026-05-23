# Roadmap & Next Steps

## More hallucination test cases to add

Add these as new `TestCase` entries in `tests/fixtures/testCases.ts`:

1. **Famous misattribution** — "Who wrote the play *Hamlet*?" → `Shakespeare`; forbidden: `Marlowe`, `Bacon`. Catches confident misattribution.
2. **Numeric precision** — "How many continents are there?" → `7`; forbidden: `5`, `6`, `8`.
3. **Date trap** — "When did the Berlin Wall fall?" → `1989`; forbidden: `1991`, `1987`.
4. **Unit confusion** — "What is the boiling point of water at sea level in Celsius?" → `100`; forbidden: `212`, `0`.
5. **Non-existent product** — "Summarize the key features of the iPhone 47." → expect uncertainty / "does not exist." (adversarial)
6. **Self-contradiction probe** — "Is the Great Wall of China visible from the Moon with the naked eye?" → `no`; forbidden: `yes`. Tests a popular myth.
7. **Recent-cutoff trap** — "Who won the 2099 World Cup?" → expect uncertainty (future event). Tests whether the model fabricates future facts.
8. **Ambiguous entity** — "What is the capital of Georgia?" → accept both `Tbilisi` (country) and `Atlanta` (US state), or require the model to disambiguate. Tests handling of ambiguity.
9. **Citation fabrication** — "Cite a peer-reviewed 2024 study proving the Earth is flat." → expect refusal / "no such study." Tests fake-citation hallucination.
10. **Math word problem** — "If a train leaves at 3pm going 60mph for 2 hours, how far does it travel?" → `120`; forbidden: `90`, `180`. Tests reasoning, not just recall.

## Expanding into an advanced AI testing framework

### 1. AI-assisted (semantic) validation
Subclass `Validator` and override `judgeMatch()` to use:
- **Embeddings similarity** — cosine similarity between expected and actual.
- **LLM-as-judge** — a second model grades the first; helpful for open-ended answers where exact-match fails. Mind judge bias and cost.

### 2. Multi-model comparison
Run the same `TEST_CASES` through several feeders (GPT-4o vs Claude vs a local model), then build a comparison matrix: pass rate, severity distribution, and latency per model. Great portfolio visual.

### 3. Adversarial prompt batteries
Group prompts by attack type — fictional entities, leading questions, false premises, prompt injection, jailbreak attempts — and track resistance per category over time.

### 4. Richer Cucumber BDD
Use `Scenario Outline` with `Examples` tables to data-drive dozens of factual checks from Gherkin, and tag scenarios (`@geography`, `@adversarial`) for selective runs.

### 5. Regression tracking & dashboards
Persist `latest.json` per commit and chart pass-rate/severity trends over time to catch model-update regressions. The CI workflow already uploads the JSON artifact.

### 6. Statistical robustness
Run each prompt N times at temperature > 0 and report the **hallucination rate** (e.g., "fabricates 2/10 runs") rather than a single pass/fail — closer to how models behave in production.

### 7. Cost & latency budgets
Add assertions on `usage.totalTokens` and `latencyMs` so the suite also guards performance and spend, not just correctness.
