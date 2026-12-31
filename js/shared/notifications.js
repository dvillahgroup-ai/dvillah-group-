import { el, emptyState } from '../core/ui.js';
import { getState } from '../core/state.js';
import { fmtDateTime } from '../core/format.js';
import { watch, ref } from '../data/repo.js';
import { where, orderBy, limit, updateDoc } from '../firebase-sdk.js';
import { pageHead } from './kit.js';

export default function render(c) {
  const uid = getState().user.uid; const box = el('div', { class: 'card' });
  let rows = [];
  const markAll = () => rows.filter((n) => !n.read).forEach((n) => updateDoc(ref('notifications', n.id), { read: true }).catch(() => {}));
  c.append(el('div', { class: 'content' }, pageHead('Notifications', 'Updates on your payments, withdrawals and orders', el('button', { class: 'btn ghost small', onclick: markAll }, 'Mark all read')), box));
  return watch('notifications', [where('uid', '==', uid), orderBy('createdAt', 'desc'), limit(50)], (r) => {
    rows = r;
    box.replaceChildren(...(r.length ? r.map((n) => el('div', { class: 'notif ' + (n.read ? '' : 'unread'), onclick: () => !n.read && updateDoc(ref('notifications', n.id), { read: true }).catch(() => {}) },
      el('strong', {}, n.title), el('div', { class: 'muted' }, n.body), el('small', { class: 'faint' }, fmtDateTime(n.createdAt)))) : [emptyState('No notifications', 'You are all caught up.', '🔔')]));
  });
}
