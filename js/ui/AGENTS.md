# js/ui/

One module per part of the page. Each exports a `create…()` function that takes the store and callbacks, attaches its listeners once and returns a `render()` that redraws from the state.

| Module | Part |
| --- | --- |
| `timeline.js` | The drawing of the pattern and its drag handle |
| `inspector.js` | The list of steps and the controls of the selected one |
| `library.js` | Saved patterns, presets, import |
| `export-panel.js` | Tabs with code, copy, download |
| `recorder.js` | The dialog for tapping a rhythm |
| `icons.js` | Icons, placed by `data-icon` attributes in the markup |
| `dom.js` | Small helpers |

## Rules

- Parts don't import each other. They talk through the store and the callbacks set in `main.js`.
- Escape names with `escapeHtml()` before they join an HTML string, or use `textContent`. Names can come from imported files.
- `render()` runs often. Keep focus, scroll position and any text being typed.
- Every icon button has an `aria-label`. Everything that works by dragging also works with the sliders and the keyboard.
- The timeline replaces its SVG on every render, including the handle under the finger. The `touchstart` and `touchmove` listeners stop Android from turning a drag into a scroll. Keep them.
