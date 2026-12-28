# Pattern format

**Project · JSON** exports a pattern that VibrrrStudio can open again with **Import JSON**.

```json
{
  "format": "vibrrrstudio",
  "version": 1,
  "name": "New message",
  "steps": [
    {"type": "tap", "duration": 60, "intensity": 0.55, "sharpness": 0.7},
    {"type": "pause", "duration": 90},
    {"type": "continuous", "duration": 220, "intensity": 1, "sharpness": 0.4, "shape": "steady"}
  ]
}
```

## File

| Key | Value |
| --- | --- |
| `format` | Always `"vibrrrstudio"` |
| `version` | Always `1` |
| `name` | Up to 40 characters |
| `steps` | Up to 40 steps, played one after the other |

## Step

| Key | Value | Used by |
| --- | --- | --- |
| `type` | `"tap"`, `"continuous"` or `"pause"` | All |
| `duration` | Milliseconds: 10–80 for taps, 80–2000 for continuous vibrations, 20–2000 for pauses | All |
| `intensity` | 0.05–1, how strong it feels | Taps, continuous |
| `sharpness` | 0–1, from low and soft to high and crisp. The interface calls it Frequency | Taps, continuous |
| `shape` | `"steady"`, `"rise"`, `"fall"` or `"swell"` | Continuous |

Shapes multiply the intensity over the duration of the step, moving linearly between these levels:

| Shape | Start | Middle | End |
| --- | --- | --- | --- |
| `steady` | 1 | 1 | 1 |
| `rise` | 0.15 | 0.575 | 1 |
| `fall` | 1 | 0.575 | 0.15 |
| `swell` | 0.15 | 1 | 0.15 |

## Reading files

Values outside the ranges are clamped and missing ones get a default. A file without the right `format` or without a `steps` list is refused. Files made before the first public version may use `buzz` for `continuous` and `flat`, `up`, `down`, `wave` for the shapes; they still open.
