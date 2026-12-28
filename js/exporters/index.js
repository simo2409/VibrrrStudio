import {toAhap} from './ahap.js';
import {toKotlin} from './kotlin.js';
import {toProject} from './project.js';
import {toSwift} from './swift.js';
import {toWeb} from './web.js';

/**
 * Every export format, in tab order.
 *
 * `supports` says which properties survive the export; the interface shows it as badges.
 * `convert` takes a pattern and returns the text of the file.
 */
export const EXPORT_FORMATS = {
  ahap: {
    label: 'iOS · AHAP',
    extension: '.ahap',
    mimeType: 'application/json',
    supports: {duration: true, intensity: true, frequency: true},
    help: 'The Core Haptics file, to add to your Xcode project. iOS decides how long taps last; continuous vibrations keep your duration.',
    convert: toAhap,
  },
  swift: {
    label: 'iOS · Swift',
    extension: '.swift',
    mimeType: 'text/plain',
    supports: {duration: true, intensity: true, frequency: true},
    help: 'The code that loads and plays the AHAP file. Keep an instance of HapticPlayer alive for as long as you need it.',
    convert: toSwift,
  },
  kotlin: {
    label: 'Android · Kotlin',
    extension: '.kt',
    mimeType: 'text/plain',
    supports: {duration: true, intensity: true, frequency: true},
    help: 'Frequency works from Android 16, on phones with a compatible motor. Others get duration and intensity, or just the rhythm if the motor can’t vary its strength.',
    convert: toKotlin,
  },
  web: {
    label: 'Web · JS',
    extension: '.js',
    mimeType: 'text/javascript',
    supports: {duration: true, intensity: false, frequency: false},
    help: 'For sites and PWAs in Chrome for Android. Safari on iPhone doesn’t let web pages vibrate.',
    convert: toWeb,
  },
  json: {
    label: 'Project · JSON',
    extension: '.json',
    mimeType: 'application/json',
    supports: {duration: true, intensity: true, frequency: true},
    help: 'The editable pattern, to keep or to pass to someone, who can reopen it with “Import JSON”.',
    convert: toProject,
  },
};
