import { el, toast, friendlyError, showFieldErrors } from '../core/ui.js';
import { getState } from '../core/state.js';
import { naira, fmtDateTime } from '../core/format.js';
import { validate, rules } from '../core/validators.js';
import { watch, col } from '../data/repo.js';
import { where, orderBy, addDoc, serverTimestamp } from '../firebase-sdk.js';
import { badge, pageHead, modal, table, kv } from '../shared/kit.js';
import { showReceipt } from './receipts.js';

const BANKS = ['Access Bank', 'Citibank', 'Ecobank', 'Fidelity Bank', 'First Bank', 'FCMB', 'GTBank', 'Heritage Bank', 'Keystone Bank', 'Polaris Bank', 'Providus Bank', 'Stanbic IBTC', 'Standard Chartered', 'Sterling Bank', 'UBA', 'Union Bank', 'Unity Bank', 'Wema Bank', 'Zenith Bank', 'Opay', 'PalmPay', 'Kuda'];

export default function render(c) {
  const s = getState(); const uid = s.user.uid; const un = [];
  const err = el('div'); const listBox = el('div');
  const f = (label, name, type = 'text', attrs = {}) => el('div', { class: 'field' }, el('label', { for: name }, label), el('input', { id: name, name, type, ...attrs }));
  const form = el('form', { novalidate: true },
    f('Recipient bank', 'recipientBank', 'text', { list: 'banks', placeholder: 'Start typing a bank' }),
    el('datalist', { id: 'banks' }, ...BANKS.map((b) => el('option', { value: b }))),
    f('Account number', 'accountNumber', 'text', { inputmode: 'numeric', maxlength: '10', placeholder: '10 digits' }),
    f('Recipient name', 'recipientName'),
    f('Amount (₦)', 'amount', 'number', { min: '1', step: '1', inputmode: 'decimal' }),
    f('Narration (optional)', 'narration', 'text', { maxlength: '100' }),
    err, el('button', { class: 'btn block', type: 'submit' }, 'Review transfer'));

  form.addEventListener('submit', (e) => {
    e.preventDefault(); err.className = ''; err.textContent = '';
    const v = Object.fromEntries(new FormData(form).entries());
    const { ok, errors } = validate(v, { recipientBank: [rules.required], accountNumber: [rules.accountNumber], recipientName: [rules.fullName], amount: [(x) => rules.amount(x)] });
    showFieldErrors(form, errors);
    if (!ok) return;
    const submit = el('button', { class: 'btn' }, 'Submit transfer request');
    const m = modal('Review your transfer', el('div', {}, kv([['Bank', v.recipientBank], ['Account number', v.accountNumber], ['Recipient', v.recipientName], ['Amount', naira(v.amount)], ['Narration', v.narration || '-']]),
      el('p', { class: 'notice', style: 'margin-top:12px' }, 'Simulated: submitting creates a request for an admin to review. No money moves.')),
      [el('button', { class: 'btn ghost', onclick: () => m.close() }, 'Edit'), submit]);
    submit.onclick = async () => {
      submit.disabled = true; submit.textContent = 'Submitting...';
      try {
        const data = { uid, userName: s.profile?.fullName || 'Member', recipientBank: v.recipientBank.trim(), accountNumber: v.accountNumber.trim(), recipientName: v.recipientName.trim(), amount: Number(v.amount), status: 'pending', simulated: true, createdAt: serverTimestamp() };
        if (v.narration.trim()) data.narration = v.narration.trim();
        await addDoc(col('transferRequests'), data);
        m.close(); form.reset(); toast('Transfer request submitted (simulated).', 'success');
      } catch (ex) { m.close(); err.className = 'form-error'; err.textContent = friendlyError(ex); }
    };
  });

  c.append(el('div', { class: 'content' }, pageHead('Send money', 'Submit a transfer request for admin review (simulated)'),
    el('div', { class: 'grid cols-2' }, el('div', { class: 'card' }, form), el('div', { class: 'card' }, el('h3', {}, 'My transfer requests'), listBox))));

  un.push(watch('transferRequests', [where('uid', '==', uid), orderBy('createdAt', 'desc')], (rows) => {
    listBox.replaceChildren(table(['Date', 'Recipient', 'Amount', 'Status', ''], rows.map((t) => [fmtDateTime(t.createdAt), `${t.recipientName} (${t.recipientBank})`, naira(t.amount), badge(t.status),
      el('button', { class: 'btn ghost small', onclick: () => showReceipt({ title: 'Transfer receipt', id: t.id, status: t.status, date: t.createdAt, amount: t.amount, rows: [['Recipient', t.recipientName], ['Bank', t.recipientBank], ['Account', t.accountNumber], ['Narration', t.narration || '-']] }) }, 'Receipt')]), 'No transfers yet.'));
  }));
  return () => un.forEach((x) => x());
}
