import { el, toast } from '../core/ui.js';
import { naira, fmtDateTime } from '../core/format.js';
import { watch } from '../data/repo.js';
import { orderBy, limit } from '../firebase-sdk.js';
import { pageHead, table, badge, formModal, confirmBox } from '../shared/kit.js';
import { reviewPayment } from '../data/ledger.js';
import { userMap } from './actions.js';
import { openCashForm } from './cashForm.js';
import { actBtn, nameOf, select, toolbar, userOptions } from './common.js';

const LABEL = { savings: 'Savings', food: 'Food Supply', funding: 'Funding', bank: 'Dvillah Bank (simulated)' };

export default async function render(c) {
  const users = await userMap().catch(() => ({}));
  let rows = [];
  const box = el('div');
  const status = select([['pending', 'Pending'], ['confirmed', 'Confirmed'], ['rejected', 'Rejected'], ['all', 'All']], 'pending');
  const service = select([['all', 'All services'], ['savings', 'Savings'], ['food', 'Food Supply'], ['funding', 'Funding'], ['bank', 'Dvillah Bank (simulated)']], 'all');
  const q = el('input', { placeholder: 'Search name or reference' });

  const reject = (r) => formModal({
    title: 'Reject payment', intro: `${r.userName || ''} · ${naira(r.amount)} · ref ${r.reference}`,
    fields: [{ name: 'note', label: 'Reason (shown to the member)', type: 'textarea', required: true }],
    submitLabel: 'Reject payment',
    onSubmit: async (v) => { await reviewPayment(r.id, 'rejected', v.note); toast('Payment rejected.', 'success'); }
  });

  const confirmPay = async (r) => {
    const ok = await confirmBox(`Confirm that ${naira(r.amount)} (reference ${r.reference}) was really received for ${LABEL[r.service] || r.service}? The member's record will be updated.`, 'Yes, confirm receipt');
    if (!ok) return;
    await reviewPayment(r.id, 'confirmed');
    toast('Payment confirmed.', 'success');
  };

  const paint = () => {
    const t = q.value.toLowerCase();
    const shown = rows.filter((r) => (status.value === 'all' || r.status === status.value)
      && (service.value === 'all' || r.service === service.value)
      && `${r.userName || ''} ${r.reference || ''}`.toLowerCase().includes(t));
    box.replaceChildren(table(['Date', 'Member', 'Service', 'Amount', 'Method', 'Reference', 'Status', ''],
      shown.map((r) => [fmtDateTime(r.createdAt), r.userName || nameOf(users, r.uid), LABEL[r.service] || r.service, naira(r.amount),
        r.method === 'cash' ? 'Cash' : 'Bank transfer', r.reference, badge(r.status),
        r.status === 'pending' ? el('div', { class: 'row-gap' }, actBtn('Confirm', () => confirmPay(r)), actBtn('Reject', async () => reject(r), 'btn ghost small')) : '']),
      'No payments match these filters.'));
  };
  [status, service].forEach((n) => n.addEventListener('change', paint));
  q.addEventListener('input', paint);

  const cashBtn = el('button', { class: 'btn', type: 'button', onclick: () => formModal({
    title: 'Record cash payment', intro: 'Choose the member who paid in cash.',
    fields: [{ name: 'uid', label: 'Member', type: 'select', options: userOptions(users), required: true }],
    submitLabel: 'Continue',
    onSubmit: async (v) => { const u = users[v.uid]; if (!u) throw new Error('Member not found.'); await openCashForm({ id: u.id, fullName: u.fullName || u.email }); }
  }) }, 'Record cash payment');

  c.append(el('div', { class: 'content' },
    pageHead('Payments', 'Confirm bank-transfer receipts only after the money is really received. Each confirmed payment updates only its own service.', cashBtn),
    el('div', { class: 'card' }, toolbar(status, service, q), box)));
  return watch('paymentRequests', [orderBy('createdAt', 'desc'), limit(300)], (r) => { rows = r; paint(); });
}
