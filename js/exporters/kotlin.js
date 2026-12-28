/**
 * Android: Kotlin code with an envelope effect for Android 16+ and a waveform for the rest.
 * https://developer.android.com/develop/ui/views/haptics/custom-haptic-effects
 */
import {SHAPES, clamp, isPause, levelAt} from '../model.js';
import {pascalCase} from './names.js';

/** Shortest time between control points that every supporting device must handle. */
const RAMP = 20;
/** Length of the slices that approximate a shape in a waveform. */
const SLICE = 25;

/**
 * Control points for VibrationEffect.BasicEnvelopeBuilder.
 * Effects start at intensity 0 and must end there, or build() throws.
 */
export function toEnvelope(steps) {
  const points = [];
  const lastIndex = steps.findLastIndex(step => !isPause(step));
  for (let i = 0; i <= lastIndex; i++) {
    const step = steps[i];
    if (isPause(step)) {
      // Move to the next step's sharpness while silent
      const next = steps.slice(i).find(other => !isPause(other));
      points.push({intensity: 0, sharpness: next.sharpness / 100, duration: step.duration});
      continue;
    }
    const intensity = step.intensity / 100;
    const sharpness = step.sharpness / 100;
    const shape = SHAPES[step.shape];
    const fadesOut = i === lastIndex || isPause(steps[i + 1]);
    const sustain = Math.max(0, step.duration - RAMP - (fadesOut ? RAMP : 0));

    points.push({intensity: intensity * shape[0][1], sharpness, duration: RAMP});
    for (let j = 1; j < shape.length; j++) {
      const duration = Math.round(sustain * (shape[j][0] - shape[j - 1][0]));
      if (duration >= RAMP) points.push({intensity: intensity * shape[j][1], sharpness, duration});
    }
    if (fadesOut) points.push({intensity: 0, sharpness, duration: RAMP});
  }
  return points;
}

/** Timings and 0–255 amplitudes for VibrationEffect.createWaveform. */
export function toWaveform(steps) {
  const timings = [];
  const amplitudes = [];
  for (const step of steps) {
    const slices = step.shape === 'steady' ? 1 : Math.max(2, Math.round(step.duration / SLICE));
    for (let i = 0; i < slices; i++) {
      const start = Math.round(step.duration * i / slices);
      const end = Math.round(step.duration * (i + 1) / slices);
      const level = step.intensity / 100 * levelAt(step.shape, (i + 0.5) / slices);
      timings.push(end - start);
      amplitudes.push(isPause(step) ? 0 : clamp(Math.round(255 * level), 1, 255));
    }
  }
  return {timings, amplitudes};
}

const float = value => `${value.toFixed(2)}f`;

function numberRows(numbers, indent) {
  const rows = [];
  for (let i = 0; i < numbers.length; i += 12) rows.push(indent + numbers.slice(i, i + 12).join(', '));
  return rows.join(',\n');
}

export function toKotlin({name, steps}) {
  const first = steps.find(step => !isPause(step));
  if (!first) return '// Add at least one tap or continuous vibration\n';

  const functionName = `play${pascalCase(name)}`;
  const {timings, amplitudes} = toWaveform(steps);
  const controlPoints = toEnvelope(steps)
    .map(p => `                .addControlPoint(${float(p.intensity)}, ${float(p.sharpness)}, ${p.duration}L)`)
    .join('\n');
  const indent = ' '.repeat(8);

  return `import android.os.Build
import android.os.VibrationEffect
import android.os.Vibrator

// AndroidManifest.xml: <uses-permission android:name="android.permission.VIBRATE" />
// minSdk 26. Usage: context.getSystemService(Vibrator::class.java).${functionName}()
fun Vibrator.${functionName}() {
    if (Build.VERSION.SDK_INT >= 36 && areEnvelopeEffectsSupported()) {
        // Android 16 and later: intensity, sharpness, duration in ms
        vibrate(
            VibrationEffect.BasicEnvelopeBuilder()
                .setInitialSharpness(${float(first.sharpness / 100)})
${controlPoints}
                .build()
        )
        return
    }
    // Other phones: duration and intensity (0–255), no frequency
    val timings = longArrayOf(
${numberRows(timings, indent)}
    )
    val amplitudes = intArrayOf(
${numberRows(amplitudes, indent)}
    )
    vibrate(VibrationEffect.createWaveform(timings, amplitudes, -1))
}
`;
}
