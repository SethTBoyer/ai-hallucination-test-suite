/**
 * features/support/world.ts
 * -----------------------------------------------------------------------------
 * Cucumber support configuration. Sets a generous timeout so live-API scenarios
 * (if enabled) don't time out, and uses the default World object for per-scenario
 * state. State shape is declared in the step definitions file.
 */

import { setDefaultTimeout } from '@cucumber/cucumber';

// 30s is plenty for mock runs and comfortable for live API calls.
setDefaultTimeout(30_000);
