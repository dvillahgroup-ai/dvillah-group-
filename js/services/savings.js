import { el, toast } from '../core/ui.js';
import { getState } from '../core/state.js';
import { naira, fmtDateTime, isoDay, toDate, addDays } from '../core/format.js';
import { watch, watchOne, getLimits } from '../data/repo.js';
import { submitPaymentRequest, requestWithdrawal } from '../data/ledger.js';
import { where, orderBy } from '../firebase-sdk.js';
import { badge, pageHead, table, formModal } from '../shared/kit.js';
import { SAVINGS } from '../config.js';

export default async function render(c) {
  const s = getState(); const uid = s.user.uid; const un = [];
  const limits = await getLimits();
  let bal = 0, wds = [];
  const total = el('div', { class: 'amount' }, '...');
  const dep = el('div'), wdl = el('div'), act = el('div'), pay = el('div');
  const reserved = () => wds.filter((w) => ['pending', 'processing'].includes(w.status)).reduce((a, w) => a + w.amount, 0);

  const deposit = () => formModal({
    title: 'Deposit savings', intro: `Pay by bank transfer, then submit your reference for admin verification.${limits.minDeposit ? ' Minimum deposit: ' + naira(limits.minDeposit) + '.' : ''}`,
    submitLabel: 'Submit deposit', fields: [{ name: 'amount', label: 'Amount (₦)', type: 'number', required: true, attrs: { min: String(limits.minDeposit || 1) } }, { name: 'reference', label: 'Payment reference', required: true }, { name: 'paymentDate', label: 'Payment date', type: 'date', value: isoDay(), required: true }],
    onSubmit: async (v) => { await submitPaymentRequest({ service: 'savings', amount: v.amount, reference: v.reference, paymentDate: v.paymentDate, userName: s.profile?.fullName }); toast('Deposit submitted for verification.', 'success'); }
  });
  const withdraw = () => formModal({
    title: 'Request withdrawal', intro: `Available to withdraw: ${naira(bal - reserved())}. Requests are processed in ${SAVINGS.processingDays} day. No fees are deducted.${limits.minWithdrawal ? ' Minimum: ' + naira(limits.minWithdrawal) + '.' : ''}`,
    submitLabel: 'Request withdrawal', fields: [{ name: 'amount', label: 'Amount (₦)', type: 'number', required: true, attrs: { min: String(limits.minWithdrawal || 1), max: String(bal - reserved()) } }, { name: 'note', label: 'Note (optional)' }],
    onSubmit: async (v) => {
      const a = Number(v.amount);
      if (a > bal - reserved()) throw new Error('Amount exceeds your available savings.');
      if (limits.minWithdrawal && a < limits.minWithdrawal) throw new Error('Below the minimum withdrawal amount.');
      await requestWithdrawal({ amount: a, note: v.note, userName: s.profile?.fullName }); toast('Withdrawal requested.', 'success');
    }
  });

  c.append(el('div', { class: 'content' }, pageHead('Savings', 'Dvillah Services · separate from your bank wallet'),
    el('div', { class: 'card balance-card' }, 'Total savings', total, el('div', { class: 'row-gap', style: 'margin-top:12px' },
      el('button', { class: 'btn', style: 'background:#fff;color:#4a1ab0;box-shadow:none', onclick: deposit }, 'Deposit'), el('button', { class: 'btn ghost', style: 'color:#fff;border-color:#fff', onclick: withdraw }, 'Withdraw'))),
    el('div', { class: 'grid cols-2' }, el('div', { class: 'card' }, el('h3', {}, 'Withdrawals'), wdl), el('div', { class: 'card' }, el('h3', {}, 'Deposit history'), dep)),
    el('div', { class: 'card' }, el('h3', {}, 'Submitted payments'), pay),
    el('div', { class: 'card' }, el('h3', {}, 'Savings activity'), act)));

  un.push(watchOne('savingsAccounts', uid, (a) => { bal = a?.balance || 0; total.textContent = naira(bal); }));
  un.push(watch('withdrawalRequests', [where('uid', '==', uid), orderBy('createdAt', 'desc')], (r) => {
    wds = r;
    wdl.replaceChildren(table(['Requested', 'Amount', 'Expected by', 'Status'], r.map((w) => [fmtDateTime(w.createdAt), naira(w.amount), toDate(w.createdAt) ? fmtDateTime(addDays(toDate(w.createdAt), SAVINGS.processingDays)) : '-', badge(w.status)]), 'No withdrawal requests.'));
  }));
  un.push(watch('savingsTransactions', [where('uid', '==', uid), orderBy('createdAt', 'desc')], (r) => {
    dep.replaceChildren(table(['Date', 'Amount', 'Method'], r.filter((t) => t.type === 'deposit').map((t) => [fmtDateTime(t.createdAt), naira(t.amount), t.method === 'cash' ? 'Cash' : 'Bank transfer']), 'No confirmed deposits yet.'));
    act.replaceChildren(table(['Date', 'Activity', 'Amount'], r.map((t) => [fmtDateTime(t.createdAt), t.type === 'deposit' ? 'Deposit' : 'Withdrawal paid', (t.type === 'deposit' ? '+' : '-') + naira(t.amount)]), 'No activity yet.'));
  }));
  un.push(watch('paymentRequests', [where('uid', '==', uid), where('service', '==', 'savings'), orderBy('createdAt', 'desc')], (r) => {
    pay.replaceChildren(table(['Date', 'Reference', 'Amount', 'Status'], r.map((p) => [fmtDateTime(p.createdAt), p.reference, naira(p.amount), badge(p.status)]), 'No submitted payments.'));
  }));
  return () => un.forEach((f) => f());
}
