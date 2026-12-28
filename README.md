# VibrrrStudio

Design vibration patterns for mobile apps in the browser, feel them on your phone, and export code for iOS, Android and the web.

**[Open VibrrrStudio](https://simo2409.github.io/VibrrrStudio/)**

<img src="docs/screenshot-phone.png" width="320" alt="VibrrrStudio on a phone: a timeline with a tap, a pause and a continuous vibration, above the controls of the selected step">

## What it does

- **Build a pattern from steps.** Taps, continuous vibrations and pauses, each with its own duration, intensity and frequency. Continuous vibrations can also rise, fall or swell.
- **Edit it your way.** Drag the handle on the timeline, use the sliders, type exact values, or tap a rhythm with your finger.
- **Try it at once.** On Android the phone vibrates as you edit. Everywhere, you can listen to the pattern as sound.
- **Start from a preset.** Success, warning, error, heartbeat, incoming call and more.
- **Take it to your app.** Export AHAP and Swift for iOS, Kotlin for Android, JavaScript for the web, or JSON to edit later.

Patterns stay in your browser and are never sent anywhere. The page only loads its font from Google Fonts.

## Try it on your phone

Open the link above in **Chrome on Android** and tap **Play**. If nothing happens, check that touch vibration is on in the phone's settings.

Browsers can only switch the motor on and off, so the page imitates intensity with rapid pulses, and frequency is only heard in the sound. Safari on iPhone doesn't let web pages vibrate at all. To feel a pattern exactly, run the exported code in an app.

## Export formats

| Format | Duration | Intensity | Frequency |
| --- | --- | --- | --- |
| iOS: AHAP file and Swift | Yes, except for taps | Yes | Yes |
| Android 16+, compatible motor | Yes | Yes | Yes |
| Other Android 8+ phones | Yes | If the motor can vary its strength | No |
| Web | Yes | No | No |

The Kotlin export covers both Android rows in one function. Read [platform support](docs/platform-support.md) for the details, and [pattern format](docs/pattern-format.md) for the JSON file.

> The generated Swift and Kotlin follow the platform documentation but have not been tested on real devices yet. Reports are welcome in the issues.

## Run it locally

The page has no dependencies and no build step. It uses JavaScript modules, so it needs a web server: opening `index.html` directly won't work.

```sh
git clone https://github.com/simo2409/VibrrrStudio.git
cd VibrrrStudio
npm start
```

Then open <http://localhost:8080>. Any other static server works too, such as `python3 -m http.server`.

Run the tests with Node.js 22 or later:

```sh
npm test
```

## Project structure

```
index.html         Page structure
css/tokens.css     Colors, fonts and radii
css/style.css      Layout and components
js/                Application code
  exporters/       One module per export format
  ui/              One module per part of the page
tests/             Unit tests
docs/              Reference documentation
```

`AGENTS.md` describes the architecture and conventions, for people and coding agents alike.

## Contributing

Bug reports, presets and new export formats are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md).

## License

[MIT](LICENSE)
