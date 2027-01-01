import { el, toast } from '../core/ui.js';
import { naira, fmtDateTime } from '../core/format.js';
import { watch } from '../data/repo.js';
import { orderBy, limit, getDoc, writeBatch, serverTimestamp, increment } from '../firebase-sdk.js';
import { db, auth } from '../firebase-init.js';
import { addAudit } from '../data/audit.js';
import { pageHead, table, badge, formModal, confirmBox } from '../shared/kit.js';
import { userMap, decide, D, notifyBatch } from './actions.js';
import { actBtn, nameOf, select, toolbar } from './common.js';

async function complete(t) {
  const u = auth.currentUser;
  if (t.uid === u.uid) throw new Error('You cannot process your own transfer.');
  const acct = await getDoc(D('bankAccounts', t.uid));
  if (!acct.exists() || Number(acct.data().balance) < t.amount) throw new Error('Member wallet balance is lower than this transfer.');
  const b = writeBatch(db);
  b.update(D('transferRequests', t.id), { status: 'completed', reviewedBy: u.uid, reviewedByEmail: u.email.toLowerCase(), reviewedAt: serverTimestamp(), reviewNote: '' });
  b.set(D('bankTransactions', `tr_${t.id}`), {
    uid: t.uid, type: 'debit', amount: t.amount, transferId: t.id, simulated: true,
    description: `Simulated transfer to ${t.recipientName} (${t.recipientBank})`, status: 'completed', createdAt: serverTimestamp()
  });
  b.update(D('bankAccounts', t.uid), { balance: increment(-t.amount), updatedAt: serverTimestamp() });
  notifyBatch(b, t.uid, 'Transfer completed', `Your simulated transfer of ${naira(t.amount)} to ${t.recipientName} is completed.`);
  addAudit(b, 'transfer.completed', 'transferRequests', t.id, { amount: t.amount, uid: t.uid });
  await b.commit();
}

export default async function render(c) {
  const users = await userMap().catch(() => ({}));
  let rows = [];
  const box = el('div');
  const status = select([['open', 'Needs action'], ['completed', 'Completed'], ['rejected', 'Rejected'], ['all', 'All']], 'open');

  const reject = (t) => formModal({
    title: 'Reject transfer', intro: `${naira(t.amount)} to ${t.recipientName}`,
    fields: [{ name: 'note', label: 'Reason (shown to the member)', type: 'textarea', required: true }],
    submitLabel: 'Reject transfer',
    onSubmit: async (v) => {
      await decide('transferRequests', t.id, 'rejected', { note: v.note, title: 'Transfer rejected', body: v.note, action: 'transfer.rejected' });
      toast('Transfer rejected.', 'success');
    }
  });

  const paint = () => {
    const shown = rows.filter((r) => status.value === 'all' ? true : status.value === 'open' ? ['pending', 'processing'].includes(r.status) : r.status === status.value);
    box.replaceChildren(table(['Requested', 'Member', 'Recipient', 'Bank', 'Account no.', 'Amount', 'Status', ''],
      shown.map((t) => [fmtDateTime(t.createdAt), t.userName || nameOf(users, t.uid), t.recipientName, t.recipientBank, t.accountNumber, naira(t.amount), badge(t.status),
        ['pending', 'processing'].includes(t.status) ? el('div', { class: 'row-gap' },
          t.status === 'pending' ? actBtn('Start processing', async () => {
            await decide('transferRequests', t.id, 'processing', { note: '', action: 'transfer.processing' }); toast('Marked as processing.', 'success');
          }, 'btn ghost small') : '',
          actBtn('Complete', async () => {
            if (!(await confirmBox(`Complete this simulated transfer of ${naira(t.amount)}? The member's simulated wallet will be debited. No real money moves.`, 'Yes, complete'))) return;
            await complete(t); toast('Transfer completed.', 'success');
          }),
          actBtn('Reject', async () => reject(t), 'btn ghost small')) : '']),
      'No transfer requests here.'));
  };
  status.addEventListener('change', paint);

  c.append(el('div', { class: 'content' },
    pageHead('Bank transfers (simulated)', 'Completing a request only debits the member\'s simulated wallet record. No real money is moved.'),
    el('div', { class: 'card' }, toolbar(status), box)));
  return watch('transferRequests', [orderBy('createdAt', 'desc'), limit(300)], (r) => { rows = r; paint(); });
}
