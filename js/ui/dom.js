export const $ = id => document.getElementById(id);

/** Escapes text that comes from people or files before it joins an HTML string. */
export const escapeHtml = text => String(text).replace(/[&<>"']/g, char => `&#${char.charCodeAt(0)};`);

export const setPressed = (button, isPressed) => button.setAttribute('aria-pressed', isPressed);

/** Shows a message above the editor. */
export function showNotice(text) {
  $('notice').textContent = text;
  $('notice').hidden = false;
}

export const hideNotice = () => { $('notice').hidden = true; };
