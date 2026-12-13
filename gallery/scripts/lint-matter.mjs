#!/usr/bin/env node
/**
 * The matter rule lint lives in the skill, so it travels with it and can lint any app:
 * skills/matter-ui/scripts/lint-matter.mjs. This file runs it from the gallery, with the same arguments, so
 * `npm run lint:matter`, `npm run test:lint` and the agent test's grader keep their paths.
 */
import "../../skills/matter-ui/scripts/lint-matter.mjs";
