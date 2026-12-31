import { el } from '../core/ui.js';
import { getState } from '../core/state.js';
import { naira, fmtDateTime, toDate } from '../core/format.js';
import { watch } from '../data/repo.js';
import { where, orderBy, limit } from '../firebase-sdk.js';
import { badge, pageHead, table } from '../shared/kit.js';
import { showReceipt } from '../bank/receipts.js';

export default function render(c) {
  const uid = getState().user.uid; const un = []; const box = el('div', { class: 'card' });
  const data = { bank: [], transfer: [], airtime: [], payment: [] };
  const paint = () => {
    const all = [
      ...data.bank.map((t) => ({ k: 'Wallet ' + t.type, t, label: t.description || t.type, amt: t.amount, sign: t.type === 'credit' ? '+' : '-', status: t.status || 'completed' })),
      ...data.transfer.map((t) => ({ k: 'Transfer', t, label: `To ${t.recipientName} (${t.recipientBank})`, amt: t.amount, sign: '-', status: t.status })),
      ...data.airtime.map((t) => ({ k: t.kind === 'data' ? 'Data' : 'Airtime', t, label: `${t.network} ${t.phone}`, amt: t.amount, sign: '-', status: t.status })),
      ...data.payment.map((t) => ({ k: 'Payment sent', t, label: `Ref ${t.reference}`, amt: t.amount, sign: '', status: t.status }))
    ].sort((a, b) => (toDate(b.t.createdAt)?.getTime() || Date.now()) - (toDate(a.t.createdAt)?.getTime() || Date.now()));
    box.replaceChildren(table(['Date', 'Type', 'Details', 'Amount', 'Status', ''], all.map((r) => [fmtDateTime(r.t.createdAt), r.k, r.label, r.sign + naira(r.amt), badge(r.status),
      el('button', { class: 'btn ghost small', onclick: () => showReceipt({ title: r.k + ' receipt', id: r.t.id, status: r.status, date: r.t.createdAt, amount: r.amt, rows: [['Details', r.label]] }) }, 'Receipt')]), 'No Dvillah Bank transactions yet.'));
  };
  const w2 = (name, key, extra = []) => un.push(watch(name, [where('uid', '==', uid), ...extra, orderBy('createdAt', 'desc'), limit(100)], (r) => { data[key] = r; paint(); }));
  w2('bankTransactions', 'bank'); w2('transferRequests', 'transfer'); w2('airtimeOrders', 'airtime');
  w2('paymentRequests', 'payment', [where('service', '==', 'bank')]);
  c.append(el('div', { class: 'content' }, pageHead('Transaction history', 'Dvillah Bank records only. Services records are under Services.'), box));
  paint();
  return () => un.forEach((f) => f());
}
