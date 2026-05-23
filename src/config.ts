/**
 * config.ts
 * -----------------------------------------------------------------------------
 * Loads LLM configuration from environment variables (via .env) and exposes a
 * single helper so every module reads config the same way.
 */

import * as dotenv from 'dotenv';
import { LLMConfig, LLMProvider } from './types';

// Load variables from a .env file at the project root, if present.
dotenv.config();

/**
 * Build an LLMConfig from environment variables.
 *
 * Recognized variables:
 *   LLM_PROVIDER     "openai" | "anthropic"   (default: "openai")
 *   LLM_MODEL        model name string         (sensible default per provider)
 *   OPENAI_API_KEY   key used when provider=openai
 *   ANTHROPIC_API_KEY key used when provider=anthropic
 *   LLM_TEMPERATURE  number string             (default: "0")
 *   LLM_MAX_TOKENS   number string             (default: "512")
 */
export function loadConfig(overrides: Partial<LLMConfig> = {}): LLMConfig {
  const provider = (overrides.provider ??
    (process.env.LLM_PROVIDER as LLMProvider) ??
    'openai') as LLMProvider;

  const defaultModel =
    provider === 'anthropic' ? 'claude-sonnet-4-20250514' : 'gpt-4o-mini';

  const apiKey =
    overrides.apiKey ??
    (provider === 'anthropic'
      ? process.env.ANTHROPIC_API_KEY
      : process.env.OPENAI_API_KEY) ??
    '';

  if (!apiKey) {
    throw new Error(
      `Missing API key for provider "${provider}". ` +
        `Set ${provider === 'anthropic' ? 'ANTHROPIC_API_KEY' : 'OPENAI_API_KEY'} in your .env file.`
    );
  }

  return {
    provider,
    model: overrides.model ?? process.env.LLM_MODEL ?? defaultModel,
    apiKey,
    temperature:
      overrides.temperature ?? Number(process.env.LLM_TEMPERATURE ?? '0'),
    maxTokens: overrides.maxTokens ?? Number(process.env.LLM_MAX_TOKENS ?? '512'),
    baseUrl: overrides.baseUrl ?? process.env.LLM_BASE_URL,
  };
}
