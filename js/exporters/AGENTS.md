# js/exporters/

One module per platform. Each exports a pure function that takes a pattern and returns the text of a file. `index.js` lists the formats, and the interface builds its tabs from that list.

## Add a format

1. Create a module with a `toSomething({name, steps})` function.
2. Add it to `EXPORT_FORMATS` in `index.js`, with an honest `supports` and a `help` text that says where the file goes.
3. Add tests in `tests/exporters.test.js`. The general ones already cover empty patterns.
4. Update `docs/platform-support.md` and the table in `README.md`.

## Rules

- Handle patterns that are empty or contain only pauses.
- Names can contain anything, emoji and reserved words included. Use `pascalCase()` and `fileName()` from `names.js`, and never put a raw name in generated code.
- Model values are percentages. Convert them to what the platform expects here, not in the model.
- Generated code is read by people: format it well and comment what they must do.
- Check platform APIs against their official documentation, and link it at the top of the module.

## Platform constraints already handled

- **AHAP:** parameter curves apply to the whole pattern, so each returns to 1 when its step ends.
- **Android envelopes:** they must end at intensity 0 or `build()` throws. Segments shorter than 20 ms may not be supported.
- **Android waveforms:** amplitude 0 means off, so vibrating steps never go below 1.
- **Web:** lists longer than 10 entries are sent in blocks.
