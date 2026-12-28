/**
 * iOS: Apple Haptic and Audio Pattern file.
 * https://developer.apple.com/documentation/corehaptics/representing-haptic-patterns-in-ahap-files
 */
import {SHAPES, isPause, startTimes} from '../model.js';

const round = value => Number(value.toFixed(3));

function toEvent(step, start) {
  return {
    Event: {
      Time: round(start),
      EventType: step.type === 'tap' ? 'HapticTransient' : 'HapticContinuous',
      ...(step.type === 'continuous' && {EventDuration: round(step.duration / 1000)}),
      EventParameters: [
        {ParameterID: 'HapticIntensity', ParameterValue: round(step.intensity / 100)},
        {ParameterID: 'HapticSharpness', ParameterValue: round(step.sharpness / 100)},
      ],
    },
  };
}

function toIntensityCurve(step, start) {
  const duration = step.duration / 1000;
  const points = SHAPES[step.shape].map(([time, level]) => ({Time: round(time * duration), ParameterValue: level}));
  // A curve applies to the whole pattern, so it must be back at 1 when the step ends
  if (points.at(-1).ParameterValue !== 1) {
    points.at(-1).Time = round(duration - 0.001);
    points.push({Time: round(duration), ParameterValue: 1});
  }
  return {
    ParameterCurve: {
      ParameterID: 'HapticIntensityControl',
      Time: round(start),
      ParameterCurveControlPoints: points,
    },
  };
}

export function toAhap({steps}) {
  const starts = startTimes(steps).map(ms => ms / 1000);
  const events = [];
  const curves = [];
  steps.forEach((step, i) => {
    if (isPause(step)) return;
    events.push(toEvent(step, starts[i]));
    if (step.shape !== 'steady') curves.push(toIntensityCurve(step, starts[i]));
  });
  return JSON.stringify({Version: 1, Pattern: [...events, ...curves]}, null, 2);
}
