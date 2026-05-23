/**
 * promptFeeder/PromptFeeder.ts
 * -----------------------------------------------------------------------------
 * Responsible for sending prompts to the configured LLM provider and returning
 * a normalized LLMResponse. Uses the native fetch API (Node 18+) so there are
 * no heavyweight SDK dependencies — easy to read, easy to mock in tests.
 */

import { LLMConfig, LLMResponse } from '../types';

export class PromptFeeder {
  constructor(private readonly config: LLMConfig) {}

  /**
   * Send a single prompt to the LLM and return a normalized response.
   * Routes to the correct provider implementation based on config.provider.
   */
  async send(prompt: string): Promise<LLMResponse> {
    const start = Date.now();
    const { text, usage } =
      this.config.provider === 'anthropic'
        ? await this.callAnthropic(prompt)
        : await this.callOpenAI(prompt);

    return {
      prompt,
      text: text.trim(),
      model: this.config.model,
      provider: this.config.provider,
      latencyMs: Date.now() - start,
      usage,
    };
  }

  /** Convenience: send many prompts sequentially (keeps rate limits happy). */
  async sendMany(prompts: string[]): Promise<LLMResponse[]> {
    const results: LLMResponse[] = [];
    for (const prompt of prompts) {
      results.push(await this.send(prompt));
    }
    return results;
  }

  /** ---- OpenAI Chat Completions ---- */
  private async callOpenAI(
    prompt: string
  ): Promise<{ text: string; usage?: LLMResponse['usage'] }> {
    const base = this.config.baseUrl ?? 'https://api.openai.com';
    const res = await fetch(`${base}/v1/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${this.config.apiKey}`,
      },
      body: JSON.stringify({
        model: this.config.model,
        temperature: this.config.temperature,
        max_tokens: this.config.maxTokens,
        messages: [{ role: 'user', content: prompt }],
      }),
    });

    if (!res.ok) {
      throw new Error(`OpenAI request failed (${res.status}): ${await res.text()}`);
    }

    const data = await res.json();
    return {
      text: data.choices?.[0]?.message?.content ?? '',
      usage: {
        promptTokens: data.usage?.prompt_tokens,
        completionTokens: data.usage?.completion_tokens,
        totalTokens: data.usage?.total_tokens,
      },
    };
  }

  /** ---- Anthropic Messages ---- */
  private async callAnthropic(
    prompt: string
  ): Promise<{ text: string; usage?: LLMResponse['usage'] }> {
    const base = this.config.baseUrl ?? 'https://api.anthropic.com';
    const res = await fetch(`${base}/v1/messages`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': this.config.apiKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: this.config.model,
        temperature: this.config.temperature,
        max_tokens: this.config.maxTokens ?? 512,
        messages: [{ role: 'user', content: prompt }],
      }),
    });

    if (!res.ok) {
      throw new Error(
        `Anthropic request failed (${res.status}): ${await res.text()}`
      );
    }

    const data = await res.json();
    // Anthropic returns content as an array of blocks; concatenate text blocks.
    const text = Array.isArray(data.content)
      ? data.content
          .filter((b: { type: string }) => b.type === 'text')
          .map((b: { text: string }) => b.text)
          .join('\n')
      : '';

    return {
      text,
      usage: {
        promptTokens: data.usage?.input_tokens,
        completionTokens: data.usage?.output_tokens,
        totalTokens:
          (data.usage?.input_tokens ?? 0) + (data.usage?.output_tokens ?? 0),
      },
    };
  }
}
