/**
 * index.ts
 * -----------------------------------------------------------------------------
 * Public API barrel. Import everything you need from "ai-hallucination-suite".
 */

export * from './types';
export * from './config';
export { PromptFeeder } from './promptFeeder/PromptFeeder';
export { MockPromptFeeder, FeederLike } from './promptFeeder/MockPromptFeeder';
export { Validator, ValidatorOptions } from './validator/Validator';
export { HallucinationScorer } from './scorer/HallucinationScorer';
export { Reporter } from './reporter/Reporter';
export { HallucinationSuite } from './HallucinationSuite';
