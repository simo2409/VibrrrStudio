/** Web: a rhythm for navigator.vibrate(), which knows neither intensity nor frequency. */
import {MAX_LIST_LENGTH, toOnOffList} from '../vibration.js';
import {pascalCase} from './names.js';

export function toWeb({name, steps}) {
  const list = toOnOffList(steps);
  if (list.length % 2 === 0) list.pop(); // a final pause does nothing
  if (!list.length) return '// Add at least one tap or continuous vibration\n';

  // The suffix keeps names such as "New" from becoming reserved words
  const pascal = pascalCase(name);
  const variable = `${pascal[0].toLowerCase()}${pascal.slice(1)}Pattern`;
  const declaration = `// Milliseconds: on, off, on…\nconst ${variable} = [${list.join(', ')}];\n`;

  if (list.length <= MAX_LIST_LENGTH) {
    return `${declaration}
// Call after a user tap
navigator.vibrate?.(${variable});
`;
  }
  return `${declaration}
// Browsers may truncate lists beyond ${MAX_LIST_LENGTH} entries, so send them in blocks
function vibrate(list) {
  let start = 0;
  for (let i = 0; i < list.length; i += ${MAX_LIST_LENGTH}) {
    const block = list.slice(i, i + ${MAX_LIST_LENGTH});
    setTimeout(() => navigator.vibrate?.(block), start);
    start += block.reduce((sum, duration) => sum + duration, 0);
  }
}

// Call after a user tap
vibrate(${variable});
`;
}
