import { el, toast } from '../core/ui.js';
import { getState } from '../core/state.js';
import { naira, fmtDateTime, isoDay } from '../core/format.js';
import { getContact, watch } from '../data/repo.js';
import { submitPaymentRequest } from '../data/ledger.js';
import { where, orderBy } from '../firebase-sdk.js';
import { badge, pageHead, table, formModal, kv } from '../shared/kit.js';
import { showReceipt } from './receipts.js';

export default async function render(c) {
  const s = getState(); const uid = s.user.uid; const un = [];
  const contact = await getContact();
  const listBox = el('div');
  const openForm = () => formModal({
    title: 'I have paid - submit reference', intro: 'After you pay into the company account, enter your payment reference. An admin verifies it before your wallet is credited (simulated).',
    submitLabel: 'Submit for verification',
    fields: [{ name: 'amount', label: 'Amount paid (₦)', type: 'number', required: true, attrs: { min: '1' } }, { name: 'reference', label: 'Payment reference / transaction ID', required: true },
      { name: 'paymentDate', label: 'Payment date', type: 'date', value: isoDay(), required: true }],
    onSubmit: async (v) => { await submitPaymentRequest({ service: 'bank', amount: v.amount, reference: v.reference, paymentDate: v.paymentDate, userName: s.profile?.fullName }); toast('Submitted. Awaiting admin verification.', 'success'); }
  });
  c.append(el('div', { class: 'content' }, pageHead('Receive money', 'Pay into the company account, then submit your reference'),
    el('div', { class: 'card' }, el('h3', {}, 'Company payment details'),
      kv([['Bank', contact.bankName], ['Account name', contact.accountName], ['Account number', contact.accountNumber]]),
      el('p', { class: 'notice', style: 'margin:12px 0' }, 'Customers do not have individual account numbers. Always submit your payment reference so an admin can attribute the payment to you.'),
      el('button', { class: 'btn', onclick: openForm }, 'Submit payment reference')),
    el('div', { class: 'card' }, el('h3', {}, 'My submitted payments'), listBox)));
  un.push(watch('paymentRequests', [where('uid', '==', uid), where('service', '==', 'bank'), orderBy('createdAt', 'desc')], (rows) => {
    listBox.replaceChildren(table(['Date', 'Reference', 'Amount', 'Status', ''], rows.map((p) => [fmtDateTime(p.createdAt), p.reference, naira(p.amount), badge(p.status),
      el('button', { class: 'btn ghost small', onclick: () => showReceipt({ title: 'Payment receipt', id: p.id, status: p.status, date: p.createdAt, amount: p.amount, rows: [['Reference', p.reference], ['Method', p.method], ['Reviewed by', p.reviewedByEmail || '-']] }) }, 'Receipt')]), 'No submitted payments yet.'));
  }));
  return () => un.forEach((x) => x());
}
