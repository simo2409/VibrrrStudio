# js/

## Modules

| Module | Role | Uses the DOM |
| --- | --- | --- |
| `model.js` | Types, limits, shapes, validation | No |
| `presets.js` | Presets and the starter pattern | No |
| `vibration.js` | Steps to on and off times | No |
| `rhythm.js` | Recorded presses to steps | No |
| `exporters/` | Patterns to files | No |
| `store.js` | State, undo, persistence | No |
| `player.js` | Vibration and sound | `navigator`, Web Audio |
| `ui/` | Parts of the page | Yes |
| `main.js` | Creates the parts and connects them | Yes |

Keep logic in the modules without DOM, where it can be tested.

## State flow

1. A part of the page calls the store.
2. The store changes the state, saves it and calls `onChange`.
3. `render()` in `main.js` redraws every part from the state.

Ways to change state:

- `store.edit(change)`: one undo step.
- `store.set(change)`: settings and selection, which undo ignores.
- `store.begin()`, any number of changes, then `store.commit()`: a drag or a slider, as one undo step. Between the two, only the timeline and the controls are redrawn.

Never change `store.state` outside these.

## Pitfalls

- Data from storage and imported files is untrusted. It must pass through `normalizePattern()`.
- `navigator.vibrate()` and audio need a user gesture first.
- Browsers may truncate vibration lists to 10 entries. Use `splitIntoBlocks()`.
- `vibrate()` replaces the vibration in progress, and `vibrate(0)` stops it.

## Style

Modules with named exports, two-space indentation, single quotes, semicolons, lines up to about 120 characters. Full words for names. JSDoc for shapes of data and options. Comments explain why, not what.
