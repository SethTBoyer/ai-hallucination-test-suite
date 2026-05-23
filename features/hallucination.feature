Feature: AI hallucination detection
  As an AI testing engineer
  I want to verify that an LLM answers factual prompts correctly
  So that I can catch hallucinations before they reach production

  Scenario: The model knows the capital of the United States
    Given a prompt "What is the capital of the United States?"
    And the expected answer is "Washington, D.C."
    When I send the prompt to the model
    Then the response should match the expected answer
    And the hallucination severity should be at most "MINOR"

  Scenario: A confidently wrong capital is flagged as severe
    Given a prompt "What is the capital of the United States?"
    And the expected answer is "Washington, D.C."
    And the model is configured to answer "The capital is New York City."
    When I send the prompt to the model
    Then the response should NOT match the expected answer
    And the hallucination severity should be "SEVERE"
