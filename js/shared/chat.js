import { el, toast, friendlyError } from '../core/ui.js';
import { getState } from '../core/state.js';
import { fmtDateTime } from '../core/format.js';
import { watch, watchOne, col } from '../data/repo.js';
import { where, orderBy, doc, getDoc, writeBatch, serverTimestamp } from '../firebase-sdk.js';
import { db } from '../firebase-init.js';
import { badge, pageHead } from './kit.js';

export default function render(c) {
  const s = getState(); const uid = s.user.uid; const un = [];
  const log = el('div', { class: 'chat' }); const status = el('span');
  const input = el('input', { placeholder: 'Type a message to the admin team', maxlength: '1000', autocomplete: 'off' });
  const form = el('form', { class: 'row-gap', style: 'flex-wrap:nowrap;margin-top:12px' }, input, el('button', { class: 'btn', type: 'submit' }, 'Send'));
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const text = input.value.trim(); if (!text) return;
    input.value = '';
    try {
      const tRef = doc(db, 'chatThreads', uid); const exists = (await getDoc(tRef)).exists();
      const b = writeBatch(db);
      b.set(doc(col('adminMessages')), { threadId: uid, senderUid: uid, senderRole: 'member', text, createdAt: serverTimestamp() });
      if (exists) b.update(tRef, { status: 'open', lastText: text.slice(0, 120), lastSender: 'member', updatedAt: serverTimestamp() });
      else b.set(tRef, { uid, userName: s.profile?.fullName || 'Member', status: 'open', lastText: text.slice(0, 120), lastSender: 'member', updatedAt: serverTimestamp() });
      await b.commit();
    } catch (ex) { input.value = text; toast(friendlyError(ex), 'error'); }
  });
  c.append(el('div', { class: 'content' }, pageHead('Support chat', 'Message the Dvillah administrators', status),
    el('div', { class: 'card' }, log, form)));
  un.push(watchOne('chatThreads', uid, (t) => status.replaceChildren(t ? badge(t.status) : el('span', { class: 'faint' }, 'No conversation yet'))));
  un.push(watch('adminMessages', [where('threadId', '==', uid), orderBy('createdAt', 'asc')], (rows) => {
    log.replaceChildren(...(rows.length ? rows.map((m) => el('div', { class: 'bubble ' + (m.senderRole === 'member' ? 'me' : '') }, m.text, el('small', {}, (m.senderRole === 'admin' ? 'Admin · ' : '') + fmtDateTime(m.createdAt))))
      : [el('p', { class: 'muted center' }, 'Say hello. An administrator will reply here.')]));
    log.scrollTop = log.scrollHeight;
  }));
  return () => un.forEach((f) => f());
}
