# Page & Play

- Before implementation, write observable acceptance criteria and name the commands and user journeys that prove them.
- Run `npm test --if-present`, `npm run typecheck`, `npm run build`, and `npm run verify:smoke`. Use the [verification skill](.cursor/skills/verify-page-and-play/SKILL.md) for integration journeys.
- When asked for final Codex review, read the base-to-head diff at the stated SHA independently. Look for user-visible regressions, authorization and data boundary mistakes, and missing verification. Cite changed file and line, failing scenario, and evidence. Clearly mark anything unverified.
- Confirm each actionable review finding against the code or a reproduction before making changes. Re-run the affected journey and request a fresh review after material follow-up changes.
- Keep credentials, payment data, and private logs out of prompts and PR evidence. Record verification separately from AI findings. Leave merging to the maintainer.
