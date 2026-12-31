import { el, toast, friendlyError } from '../core/ui.js';
import { fmtDateTime } from '../core/format.js';
import { watch } from '../data/repo.js';
import { orderBy } from '../firebase-sdk.js';
import { adminWrite, stamp } from './actions.js';
import { auth } from '../firebase-init.js';
import { badge, pageHead, table, formModal } from '../shared/kit.js';

export default function render(c) {
  const box = el('div', { class: 'card' });
  const create = () => formModal({ title: 'New announcement', submitLabel: 'Publish', fields: [{ name: 'title', label: 'Title', required: true }, { name: 'body', label: 'Message', type: 'textarea', required: true }],
    onSubmit: async (v) => { await adminWrite('announcements', null, { title: v.title, body: v.body, active: true, createdBy: auth.currentUser.email.toLowerCase(), createdAt: stamp() }, 'announcement.published', { title: v.title }, { create: true }); toast('Published.', 'success'); } });
  c.append(el('div', { class: 'content' }, pageHead('Announcements', 'Shown on members\' Bank dashboard', el('button', { class: 'btn', onclick: create }, 'New announcement')), box));
  return watch('announcements', [orderBy('createdAt', 'desc')], (r) => {
    box.replaceChildren(table(['Date', 'Title', 'Message', 'Status', ''], r.map((a) => [fmtDateTime(a.createdAt), a.title, a.body, badge(a.active ? 'active' : 'closed'),
      el('button', { class: 'btn ghost small', onclick: async () => { try { await adminWrite('announcements', a.id, { active: !a.active }, 'announcement.toggled', { title: a.title, active: !a.active }); } catch (e) { toast(friendlyError(e), 'error'); } } }, a.active ? 'Hide' : 'Show')]), 'No announcements.'));
  });
}
