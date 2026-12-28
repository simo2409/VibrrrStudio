import {continuous, pause, tap} from './model.js';

/** Starting points shown in the library. */
export const PRESETS = [
  {name: 'Selection', steps: [tap(15, 45, 80)]},
  {name: 'Success', steps: [tap(25, 55, 60), pause(90), tap(40, 100, 75)]},
  {name: 'Warning', steps: [continuous(140, 70, 40), pause(100), continuous(140, 70, 40)]},
  {
    name: 'Error',
    steps: [tap(50, 100, 90), pause(60), tap(50, 100, 90), pause(60), continuous(280, 90, 20, 'fall')],
  },
  {name: 'Message', steps: [tap(60, 55, 70), pause(90), continuous(220, 100, 40)]},
  {
    name: 'Heartbeat',
    steps: [
      tap(60, 70, 15), pause(110), tap(80, 100, 10), pause(520),
      tap(60, 70, 15), pause(110), tap(80, 100, 10),
    ],
  },
  {name: 'Build-up', steps: [continuous(900, 100, 50, 'rise'), tap(40, 100, 100)]},
  {
    name: 'Call',
    steps: [
      continuous(600, 85, 45, 'swell'), pause(250),
      continuous(600, 85, 45, 'swell'), pause(900),
    ],
  },
];

/** The pattern a first-time visitor finds open. */
export const starterPattern = () =>
  ({id: 'starter', name: 'New message', steps: structuredClone(PRESETS[4].steps)});
