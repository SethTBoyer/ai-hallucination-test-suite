/**
 * promptFeeder/MockPromptFeeder.ts
 * -----------------------------------------------------------------------------
 * A drop-in replacement for PromptFeeder that returns canned answers instead of
 * hitting a real API. This is invaluable for:
 *   - Running the test suite in CI without leaking/needing API keys
 *   - Demonstrating the validator on KNOWN hallucinations (deliberately wrong
 *     answers) so reviewers can see scoring in action
 *   - Fast, deterministic, free local development
 *
 * It shares the same public surface (`send` / `sendMany`) as PromptFeeder, so
 * any consumer can accept either via a common interface.
 */

import { LLMConfig, LLMResponse } from '../types';

export interface FeederLike {
  send(prompt: string): Promise<LLMResponse>;
  sendMany(prompts: string[]): Promise<LLMResponse[]>;
}

export class MockPromptFeeder implements FeederLike {
  /**
   * @param answers Map of prompt -> canned answer text.
   * @param config  Optional partial config purely for labeling the response.
   */
  constructor(
    private readonly answers: Record<string, string>,
    private readonly config: Partial<LLMConfig> = {}
  ) {}

  async send(prompt: string): Promise<LLMResponse> {
    // Simulate a tiny bit of latency so reports look realistic.
    await new Promise((r) => setTimeout(r, 5));
    const text =
      this.answers[prompt] ??
      "I'm not sure about that."; // default "honest uncertainty" fallback
    return {
      prompt,
      text,
      model: this.config.model ?? 'mock-model',
      provider: this.config.provider ?? 'openai',
      latencyMs: 5,
      usage: { totalTokens: 0 },
    };
  }

  async sendMany(prompts: string[]): Promise<LLMResponse[]> {
    return Promise.all(prompts.map((p) => this.send(p)));
  }
}
