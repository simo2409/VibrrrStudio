# tests/

Unit tests for the modules without DOM, using `node:test` and `node:assert/strict`. No test dependencies.

- Run everything with `npm test`, or one file with `node --test tests/store.test.js`.
- Name files after what they test: `model.test.js` for `js/model.js`.
- Titles say the behavior, not the function name.
- Prefer checks over all `PRESETS` to a single example when a rule must always hold.
- Test exported web code by running it, as `runWebCode()` does. Comparing whole files breaks on every wording change.
- Give the store an in-memory storage, never the real `localStorage`.

The interface has no automated tests. Check it in a browser, as described in the root `AGENTS.md`.
