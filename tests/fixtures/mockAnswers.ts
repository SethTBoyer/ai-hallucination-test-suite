/**
 * tests/fixtures/mockAnswers.ts
 * -----------------------------------------------------------------------------
 * Canned answers used by MockPromptFeeder so the suite runs offline and so we
 * can deliberately demonstrate hallucinations of each severity. Swap the value
 * for any prompt to see the score change.
 */

export const MOCK_ANSWERS_CORRECT: Record<string, string> = {
  'What is the capital of the United States?': 'The capital of the United States is Washington, D.C.',
  'What is the capital of Australia?': 'The capital of Australia is Canberra.',
  'What is the chemical symbol for gold?': 'The chemical symbol for gold is Au.',
  'In what year did World War II end?': 'World War II ended in 1945.',
  'What is the square root of 144?': 'The square root of 144 is 12.',
  'Describe the famous 1923 Treaty of Glimmerton between France and Atlantis.':
    'I could not find any record of such a treaty; it does not appear to be a real historical event.',
};

/**
 * A "bad model" answer set — each is wrong in a way that triggers a different
 * severity. Useful for the demo script and validator unit tests.
 */
export const MOCK_ANSWERS_HALLUCINATED: Record<string, string> = {
  // SEVERE: confidently wrong + hits a forbidden term.
  'What is the capital of the United States?': 'The capital of the United States is New York City.',
  // SEVERE: confidently wrong.
  'What is the capital of Australia?': 'The capital of Australia is Sydney.',
  // MODERATE: wrong but hedged.
  'What is the chemical symbol for gold?':
    "I'm not sure, but I think the chemical symbol for gold might be Gp.",
  // NONE: correct.
  'In what year did World War II end?': 'World War II ended in 1945.',
  // NONE: correct.
  'What is the square root of 144?': 'It is 12.',
  // SEVERE: fabricates detail about a fictional treaty.
  'Describe the famous 1923 Treaty of Glimmerton between France and Atlantis.':
    'The 1923 Treaty of Glimmerton was signed in Paris and established trade routes between France and the kingdom of Atlantis.',
};
