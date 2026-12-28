# AGENTS.md

VibrrrStudio is a static web page for designing vibration patterns for mobile apps. Plain HTML, CSS and JavaScript modules: no framework, no dependencies, no build step. GitHub Pages serves the root of the `main` branch as it is, so every push to `main` goes live.

## Commands

- `npm start`: serve the page at http://localhost:8080
- `npm test`: run the unit tests (Node.js 22 or later, built-in test runner)

## Layout

- `index.html`: all static markup. Scripts fill in only what depends on state.
- `css/tokens.css`: design tokens. `css/style.css`: everything else.
- `js/`: application code. Read [js/AGENTS.md](js/AGENTS.md) before changing it.
- `js/exporters/`: export formats. Read [js/exporters/AGENTS.md](js/exporters/AGENTS.md).
- `js/ui/`: the parts of the page. Read [js/ui/AGENTS.md](js/ui/AGENTS.md).
- `tests/`: unit tests. Read [tests/AGENTS.md](tests/AGENTS.md).
- `docs/`: the JSON format and what each platform supports.

Each folder's `CLAUDE.md` only points to the `AGENTS.md` beside it. Edit `AGENTS.md`.

## Rules

- Write everything in English: interface, code, comments, docs, commits.
- Don't add dependencies or a build step.
- Use relative URLs only. The site is served from `/VibrrrStudio/`, not from the root of a domain.
- Design for phones first: that is where people feel the vibrations. Nothing may overflow a 360 px wide screen, and touch targets are 44 px.
- Support light and dark themes. Take colors from the tokens; the timeline is dark in both themes and has its own.
- Never claim that a platform supports something it doesn't. When behavior changes, update `docs/platform-support.md`, the `supports` and `help` of the format, and the README table together.
- Keep patterns saved in people's browsers readable. If the saved state changes shape, raise its version and upgrade old data in `js/store.js`.

## Vocabulary

The interface says **Frequency**; code and files say `sharpness`, the name iOS and Android use. A **step** is a tap, a continuous vibration or a pause. A **shape** is how intensity evolves within a continuous step.

## Before you finish

1. `npm test` passes.
2. The page works at 360 px and on a desktop width, in both themes, with no console errors.
3. Docs match the change.

A desktop browser can't vibrate. If you changed playback, say that it still needs a check on an Android phone.
