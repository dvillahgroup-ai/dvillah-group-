import { el, toast } from '../core/ui.js';
import { naira, fmtDateTime } from '../core/format.js';
import { watch, getLimits } from '../data/repo.js';
import { orderBy, limit } from '../firebase-sdk.js';
import { pageHead, table, formModal } from '../shared/kit.js';
import { userMap, adminWrite, stamp } from './actions.js';
import { nameOf, sum, statCard } from './common.js';

export default async function render(c) {
  const users = await userMap().catch(() => ({}));
  let accts = []; let txs = []; let lim = await getLimits().catch(() => ({ minDeposit: 0, minWithdrawal: 0 }));
  const top = el('div'); const a = el('div'); const t = el('div');
  const paint = () => {
    top.replaceChildren(statCard('Savings (customer funds)', [
      ['Savings accounts', String(accts.length)], ['Total savings balances', naira(sum(accts, (x) => x.balance))],
      ['Minimum deposit', naira(lim.minDeposit)], ['Minimum withdrawal', naira(lim.minWithdrawal)]],
      'Deposits are added when a payment is confirmed. Withdrawals are handled on the Withdrawals page. No fees apply.'));
    a.replaceChildren(table(['Member', 'Balance'], accts.slice().sort((x, y) => (y.balance || 0) - (x.balance || 0)).map((x) => [nameOf(users, x.id), naira(x.balance)]), 'No savings accounts yet.'));
    t.replaceChildren(table(['Date', 'Member', 'Type', 'Amount'], txs.map((x) => [fmtDateTime(x.createdAt), nameOf(users, x.uid), x.type, naira(x.amount)]), 'No savings transactions yet.'));
  };
  const setLimits = el('button', { class: 'btn', type: 'button', onclick: () => formModal({
    title: 'Savings minimums', intro: 'Use 0 for no minimum.',
    fields: [
      { name: 'minDeposit', label: 'Minimum deposit (₦)', type: 'number', value: lim.minDeposit ?? 0, required: true, attrs: { min: '0' } },
      { name: 'minWithdrawal', label: 'Minimum withdrawal (₦)', type: 'number', value: lim.minWithdrawal ?? 0, required: true, attrs: { min: '0' } }],
    submitLabel: 'Save minimums',
    onSubmit: async (v) => {
      const d = Number(v.minDeposit); const w = Number(v.minWithdrawal);
      if (!(d >= 0) || !(w >= 0)) throw new Error('Enter valid amounts (0 or more).');
      await adminWrite('settings', 'limits', { minDeposit: d, minWithdrawal: w, updatedAt: stamp() }, 'settings.limits', { minDeposit: d, minWithdrawal: w }, { merge: true });
      lim = { ...lim, minDeposit: d, minWithdrawal: w }; paint(); toast('Minimums saved.', 'success');
    }
  }) }, 'Set minimums');

  c.append(el('div', { class: 'content' }, pageHead('Savings', 'Member savings balances and deposit history.', setLimits),
    el('div', { class: 'grid' }, top, el('div', { class: 'card' }, el('h3', {}, 'Accounts'), a), el('div', { class: 'card' }, el('h3', {}, 'Recent transactions'), t))));
  const u1 = watch('savingsAccounts', [], (r) => { accts = r; paint(); });
  const u2 = watch('savingsTransactions', [orderBy('createdAt', 'desc'), limit(100)], (r) => { txs = r; paint(); });
  return () => { u1(); u2(); };
}
