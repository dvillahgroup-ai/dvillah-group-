import { el, toast, friendlyError } from '../core/ui.js';
import { fmtDateTime } from '../core/format.js';
import { watch } from '../data/repo.js';
import { where, orderBy, doc, collection, writeBatch, serverTimestamp } from '../firebase-sdk.js';
import { db, auth } from '../firebase-init.js';
import { adminWrite, stamp, notifyBatch } from './actions.js';
import { badge, pageHead } from '../shared/kit.js';

export default function render(c) {
  const un = []; let stopConv = null; let current = null;
  const inbox = el('div', { class: 'card' }), conv = el('div', { class: 'card' }, el('p', { class: 'muted' }, 'Select a conversation.'));
  c.append(el('div', { class: 'content' }, pageHead('Admin chat', 'Member conversations'), el('div', { class: 'grid cols-2' }, inbox, conv)));

  function open(t) {
    current = t.id; if (stopConv) stopConv();
    const log = el('div', { class: 'chat' }); const input = el('input', { placeholder: 'Reply...', maxlength: '1000', autocomplete: 'off' });
    const form = el('form', { class: 'row-gap', style: 'flex-wrap:nowrap;margin-top:12px' }, input, el('button', { class: 'btn', type: 'submit' }, 'Reply'));
    form.addEventListener('submit', async (e) => {
      e.preventDefault(); const text = input.value.trim(); if (!text) return; input.value = '';
      try {
        const u = auth.currentUser; const b = writeBatch(db);
        b.set(doc(collection(db, 'adminMessages')), { threadId: t.id, senderUid: u.uid, senderRole: 'admin', text, createdAt: serverTimestamp() });
        b.update(doc(db, 'chatThreads', t.id), { lastText: text.slice(0, 120), lastSender: 'admin', updatedAt: serverTimestamp() });
        notifyBatch(b, t.id, 'New reply from Dvillah', text.slice(0, 120));
        await b.commit();
      } catch (ex) { input.value = text; toast(friendlyError(ex), 'error'); }
    });
    const toggle = el('button', { class: 'btn ghost small', onclick: async () => { try { await adminWrite('chatThreads', t.id, { status: t.status === 'open' ? 'closed' : 'open', updatedAt: stamp() }, 'chat.status_changed', { member: t.userName }); } catch (ex) { toast(friendlyError(ex), 'error'); } } }, t.status === 'open' ? 'Close conversation' : 'Reopen');
    conv.replaceChildren(el('div', { class: 'row-gap', style: 'justify-content:space-between' }, el('h3', {}, t.userName), el('div', { class: 'row-gap' }, badge(t.status), toggle)), log, form);
    stopConv = watch('adminMessages', [where('threadId', '==', t.id), orderBy('createdAt', 'asc')], (rows) => {
      log.replaceChildren(...rows.map((m) => el('div', { class: 'bubble ' + (m.senderRole === 'admin' ? 'me' : '') }, m.text, el('small', {}, fmtDateTime(m.createdAt)))));
      log.scrollTop = log.scrollHeight;
    });
  }
  un.push(watch('chatThreads', [orderBy('updatedAt', 'desc')], (rows) => {
    inbox.replaceChildren(el('h3', {}, 'Inbox'), ...(rows.length ? rows.map((t) => el('div', { class: 'list-row', style: 'cursor:pointer', onclick: () => open(t) },
      el('div', {}, el('strong', {}, t.userName), el('div', { class: 'muted', style: 'font-size:.85rem' }, (t.lastSender === 'member' ? '' : 'You: ') + t.lastText)), el('div', {}, badge(t.status), el('div', { class: 'faint', style: 'font-size:.75rem' }, fmtDateTime(t.updatedAt))))) : [el('p', { class: 'muted' }, 'No conversations yet.')]));
    const cur = rows.find((r) => r.id === current); if (cur && stopConv === null) open(cur);
  }));
  return () => { un.forEach((f) => f()); if (stopConv) stopConv(); };
}
