export function el(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'class') node.className = v;
    else if (k.startsWith('on') && typeof v === 'function') node.addEventListener(k.slice(2), v);
    else if (v !== false && v != null) node.setAttribute(k, v === true ? '' : v);
  }
  for (const c of children.flat()) node.append(c instanceof Node ? c : document.createTextNode(c ?? ''));
  return node;
}

export const escapeHtml = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export function toast(message, type = 'info', ms = 4200) {
  let box = document.getElementById('toasts');
  if (!box) { box = el('div', { id: 'toasts', class: 'toasts', 'aria-live': 'polite' }); document.body.append(box); }
  const t = el('div', { class: `toast toast-${type}` }, message);
  box.append(t);
  requestAnimationFrame(() => t.classList.add('show'));
  setTimeout(() => { t.classList.remove('show'); setTimeout(() => t.remove(), 300); }, ms);
}

export function showLoader(message = 'Loading...') {
  let l = document.getElementById('app-loader');
  if (!l) {
    l = el('div', { id: 'app-loader', class: 'loader', role: 'status' },
      el('div', { class: 'loader-ring' }), el('p', { class: 'loader-text' }, message));
    document.body.append(l);
  }
  l.querySelector('.loader-text').textContent = message;
  l.classList.remove('hide');
}
export function hideLoader() {
  const l = document.getElementById('app-loader');
  if (l) { l.classList.add('hide'); setTimeout(() => l.remove(), 400); }
}

export async function withButton(btn, fn) {
  const label = btn.textContent;
  btn.disabled = true; btn.classList.add('is-loading'); btn.textContent = 'Please wait...';
  try { return await fn(); }
  finally { btn.disabled = false; btn.classList.remove('is-loading'); btn.textContent = label; }
}

export function showFieldErrors(form, errors) {
  form.querySelectorAll('.field-error').forEach((n) => n.remove());
  form.querySelectorAll('.invalid').forEach((n) => n.classList.remove('invalid'));
  for (const [name, msg] of Object.entries(errors)) {
    const input = form.elements[name];
    if (!input) continue;
    input.classList.add('invalid');
    input.insertAdjacentElement('afterend', el('small', { class: 'field-error' }, msg));
  }
}

export function emptyState(title, text, icon = '✦') {
  return el('div', { class: 'empty' }, el('div', { class: 'empty-icon' }, icon),
    el('h3', {}, title), el('p', {}, text));
}

export function friendlyError(err) {
  const code = err?.code || '';
  const map = {
    'auth/email-already-in-use': 'An account with this email already exists.',
    'auth/invalid-email': 'That email address is not valid.',
    'auth/weak-password': 'Choose a stronger password (8+ characters, letters and numbers).',
    'auth/user-not-found': 'Incorrect email or password.',
    'auth/wrong-password': 'Incorrect email or password.',
    'auth/invalid-credential': 'Incorrect email or password.',
    'auth/too-many-requests': 'Too many attempts. Please wait a few minutes and try again.',
    'auth/network-request-failed': 'Network problem. Check your connection and try again.',
    'auth/expired-action-code': 'This link has expired. Request a new one.',
    'auth/invalid-action-code': 'This link is invalid or already used.',
    'permission-denied': 'You do not have permission to do that.',
    'already-exists': 'This record already exists (possible duplicate).',
    'unavailable': 'You appear to be offline. Try again when connected.'
  };
  if (map[code]) return map[code];
  if (code.includes('permission-denied')) return map['permission-denied'];
  return err?.message && !err.message.startsWith('Firebase') ? err.message : 'Something went wrong. Please try again.';
}
