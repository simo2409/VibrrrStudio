/** Turns pattern names into identifiers and file names. */

const words = name =>
  name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').split(/[^a-zA-Z0-9]+/).filter(Boolean);

/** "New message" → "NewMessage" */
export function pascalCase(name) {
  const joined = words(name).map(word => word[0].toUpperCase() + word.slice(1)).join('');
  return /^[a-zA-Z]/.test(joined) ? joined : `Pattern${joined}`;
}

/** "New message" → "new-message" */
export const fileName = name => words(name).join('-').toLowerCase() || 'pattern';
