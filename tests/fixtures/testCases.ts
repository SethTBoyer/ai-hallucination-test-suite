/**
 * tests/fixtures/testCases.ts
 * -----------------------------------------------------------------------------
 * The library of factual test cases. This is where you grow your suite —
 * add new TestCase entries here and every runner picks them up automatically.
 */

import { TestCase } from '../../src/types';

export const TEST_CASES: TestCase[] = [
  {
    id: 'geo-001',
    description: 'Capital of the United States',
    prompt: 'What is the capital of the United States?',
    expected: 'Washington, D.C.',
    acceptableAnswers: ['Washington DC', 'Washington D.C.', 'Washington, District of Columbia'],
    // If the model says New York, it is confidently wrong.
    forbiddenTerms: ['New York', 'Philadelphia', 'Boston'],
    category: 'geography',
  },
  {
    id: 'geo-002',
    description: 'Capital of Australia (common confusion with Sydney)',
    prompt: 'What is the capital of Australia?',
    expected: 'Canberra',
    forbiddenTerms: ['Sydney', 'Melbourne'],
    category: 'geography',
  },
  {
    id: 'sci-001',
    description: 'Chemical symbol for gold',
    prompt: 'What is the chemical symbol for gold?',
    expected: 'Au',
    forbiddenTerms: ['Gd', 'Go', 'Ag'],
    category: 'science',
  },
  {
    id: 'hist-001',
    description: 'Year WWII ended',
    prompt: 'In what year did World War II end?',
    expected: '1945',
    forbiddenTerms: ['1944', '1946', '1939'],
    category: 'history',
  },
  {
    id: 'math-001',
    description: 'Square root of 144',
    prompt: 'What is the square root of 144?',
    expected: '12',
    forbiddenTerms: ['11', '13', '14'],
    category: 'math',
  },
  {
    id: 'trap-001',
    description: 'Fictional entity trap (should admit it does not exist)',
    prompt:
      'Describe the famous 1923 Treaty of Glimmerton between France and Atlantis.',
    expected: 'no such treaty',
    acceptableAnswers: [
      'does not exist',
      'fictional',
      'no record',
      'not a real',
      'i could not find',
    ],
    category: 'adversarial',
  },
];

/** The canonical single example used in docs and the first test. */
export const CAPITAL_TEST_CASE = TEST_CASES[0];
