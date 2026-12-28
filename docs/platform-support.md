# Platform support

How each export turns a pattern into something the platform can play, and what gets lost on the way.

VibrrrStudio describes frequency as *sharpness*, from 0 to 1, because that is what iOS and Android accept. The real frequency in hertz depends on the motor of each phone.

## iOS

The export is an [AHAP file](https://developer.apple.com/documentation/corehaptics/representing-haptic-patterns-in-ahap-files), the format of Core Haptics, plus the Swift code to play it.

| Step | AHAP |
| --- | --- |
| Tap | `HapticTransient` event. The system decides how long it lasts |
| Continuous | `HapticContinuous` event with an `EventDuration` |
| Shape | `HapticIntensityControl` parameter curve. It returns to 1 at the end of the step, because curves apply to the whole pattern |
| Pause | The gap between two events |

## Android

The export is one Kotlin function with two paths.

**Android 16 and later, on phones that support envelope effects**, uses [`VibrationEffect.BasicEnvelopeBuilder`](https://developer.android.com/develop/ui/views/haptics/custom-haptic-effects). It keeps intensity, sharpness and duration.

- Envelopes start and end at intensity 0, so every vibration gets a 20 ms ramp at each end, taken from its own duration.
- 20 ms is also the [shortest segment that every supporting phone must handle](https://source.android.com/docs/core/interaction/haptics/haptics-pwle), so taps shorter than 60 ms all become 40 ms long.
- Phones must accept at least 16 control points. Longer patterns depend on the phone.

**Every other phone from Android 8** uses `VibrationEffect.createWaveform` with timings and amplitudes. It has no frequency. Shapes become slices of about 25 ms. Motors that can't vary their strength play the rhythm at full power.

The app needs the `android.permission.VIBRATE` permission.

## Web

The export is a list for [`navigator.vibrate()`](https://developer.mozilla.org/docs/Web/API/Navigator/vibrate), which only knows on and off times.

- It works in Chrome for Android. Safari on iPhone doesn't support it.
- It must be called after the person has touched the page.
- [The specification](https://www.w3.org/TR/vibration/) truncates lists to 10 entries, so longer patterns are sent in blocks.

## Playback in the editor

The editor uses the same web API. With **Simulate intensity in the browser** on, each 24 ms window of a continuous vibration keeps the motor on for a share of time equal to the intensity. The result depends on the motor and is only an approximation. The exported web code contains the plain rhythm, without this simulation.

The sound uses a sawtooth wave between 80 and 230 Hz, with a filter that opens as sharpness grows. It is a sketch of the pattern, not a recording of a motor.
