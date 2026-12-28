# Contributing

Thank you for helping out.

## Report a problem

Open an issue with what you did, what you expected and what happened. For vibration problems, add the phone model, the system version and the browser. For problems with exported code, attach the **Project · JSON** export of the pattern.

## Change the code

1. Fork the repository and create a branch.
2. Read [AGENTS.md](AGENTS.md) for the architecture and conventions.
3. Make the change, with tests for any logic.
4. Run `npm test`.
5. Try the page on a phone-sized screen, in light and dark theme. For playback changes, try it in Chrome on an Android phone.
6. Open a pull request that says what changes for people who use the page.

## Common additions

- **A preset:** add it to `js/presets.js`. The tests check that its values are valid.
- **An export format:** follow the steps in [js/exporters/AGENTS.md](js/exporters/AGENTS.md).

By contributing you agree that your work is released under the [MIT license](LICENSE).
