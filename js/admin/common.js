import { el, toast, friendlyError, withButton } from '../core/ui.js';
import { kv } from '../shared/kit.js';

export function actBtn(label, fn, cls = 'btn small') {
  const b = el('button', { class: cls, type: 'button' }, label);
  b.addEventListener('click', () => withButton(b, async () => {
    try { await fn(); } catch (e) { console.error(e); toast(friendlyError(e), 'error'); }
  }));
  return b;
}

export const sum = (rows, f) => rows.reduce((t, r) => t + (Number(f(r)) || 0), 0);

export const nameOf = (users, id) => (users[id] && (users[id].fullName || users[id].email)) || (id ? String(id).slice(0, 8) : '-');

export const select = (options, value) =>
  el('select', {}, ...options.map(([v, l]) => el('option', { value: v, selected: String(v) === String(value ?? '') }, l)));

export const statCard = (title, pairs, note) =>
  el('div', { class: 'card' }, el('h3', {}, title), kv(pairs),
    note ? el('p', { class: 'faint', style: 'margin-top:8px;font-size:.85rem' }, note) : '');

export const toolbar = (...nodes) => el('div', { class: 'row-gap', style: 'margin-bottom:10px;flex-wrap:wrap' },
  ...nodes.map((n) => el('div', { class: 'field', style: 'margin:0' }, n)));

export const userOptions = (users) =>
  Object.values(users).sort((a, b) => String(a.fullName || '').localeCompare(String(b.fullName || '')))
    .map((u) => [u.id, `${u.fullName || 'Unnamed'} · ${u.email || ''}`]);

export const DAY = 86400000;
export const dayDiff = (fromDate, toDate) =>
  Math.floor((Date.UTC(toDate.getFullYear(), toDate.getMonth(), toDate.getDate()) - Date.UTC(fromDate.getFullYear(), fromDate.getMonth(), fromDate.getDate())) / DAY);
