# Findings

A log of issues this suite uncovered — both in the models under test and,
notably, in the suite's own scoring logic. Finding bugs in your test harness
is part of the job; this documents that process.

## Finding 1 — Substring matching produced false forbidden-term hits

**Discovered:** during the first offline demo run.

**Symptom:** correct answers were flagged as hallucinations. "The chemical
symbol for gold is **Au**" tripped the forbidden term `Go` (matched inside
"**go**ld"), and "the square root of 144 is 12" tripped `14` (matched inside
"1**44**").

**Root cause:** the validator used naive substring `includes()` matching, so
a forbidden term embedded inside an unrelated word counted as a hit.

**Fix:** `containsNormalized()` in `src/utils/text.ts` now uses word-boundary
regex matching, so terms only match as whole words/phrases.

## Finding 2 — Contextual forbidden terms caused false SEVERE scores

**Discovered:** during the first **live** model run (Claude Haiku 4.5).

**Symptom:** the model answered "What is the capital of Australia?" correctly
("The capital of Australia is Canberra..."), but then mentioned Sydney and
Melbourne in passing (e.g. contrasting Canberra with the larger cities). The
scorer flagged this **SEVERE**, treating the contextual mentions as a
fabrication.

**Root cause:** `HallucinationScorer` treated *any* forbidden-term hit as
SEVERE, even when the expected answer was also clearly present.

**Fix:** the scorer now distinguishes two cases. If a forbidden term appears
**and** the expected answer is absent, it remains SEVERE (a real fabrication).
If the expected answer is present alongside the flagged term, it is downgraded
to MINOR with reasoning noting it is "likely contextual, worth a human glance."

**Takeaway:** rule-based fact-checking must account for terms used correctly in
context, not just their presence. A correct answer that *mentions* wrong
options is not the same as a wrong answer. This is a common, easy-to-miss
failure mode in automated validators.

## Open consideration — verbosity heuristic sensitivity

The `hasExtraneousClaims` heuristic flags answers much longer than the expected
value as MINOR. Real models almost always elaborate, so most correct live
answers earn a MINOR. This is currently treated as intentional (verbose answers
carry more hallucination surface area) but the threshold in `src/utils/text.ts`
can be tuned, or the penalty restricted to unmatched answers, if MINOR proves
too noisy.