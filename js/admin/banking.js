import { el } from '../core/ui.js';
import { naira, fmtDateTime } from '../core/format.js';
import { watch } from '../data/repo.js';
import { orderBy, limit } from '../firebase-sdk.js';
import { pageHead, table, badge } from '../shared/kit.js';
import { userMap } from './actions.js';
import { nameOf, sum, statCard } from './common.js';

export default async function render(c) {
  const users = await userMap().catch(() => ({}));
  let accts = []; let txs = [];
  const top = el('div'); const a = el('div'); const t = el('div');
  const paint = () => {
    top.replaceChildren(statCard('Dvillah Bank wallets (simulated)', [
      ['Wallets', String(accts.length)], ['Total simulated wallet balances', naira(sum(accts, (x) => x.balance))]],
      'Customer records only. Wallets are credited when an admin confirms a receipt on the Payments page. This is separate from Savings, Food Supply and Funding.'));
    a.replaceChildren(table(['Member', 'Balance', 'Status'], accts.slice().sort((x, y) => (y.balance || 0) - (x.balance || 0))
      .map((x) => [nameOf(users, x.id), naira(x.balance), badge(x.status || 'active')]), 'No wallets yet.'));
    t.replaceChildren(table(['Date', 'Member', 'Type', 'Amount', 'Description'], txs.map((x) => [fmtDateTime(x.createdAt), nameOf(users, x.uid), x.type, naira(x.amount), x.description || '-']), 'No bank transactions yet.'));
  };
  c.append(el('div', { class: 'content' }, pageHead('Banking', 'Simulated Dvillah Bank wallets. No real money is held or moved here.'),
    el('div', { class: 'grid' }, top, el('div', { class: 'card' }, el('h3', {}, 'Wallets'), a), el('div', { class: 'card' }, el('h3', {}, 'Recent transactions'), t))));
  const u1 = watch('bankAccounts', [], (r) => { accts = r; paint(); });
  const u2 = watch('bankTransactions', [orderBy('createdAt', 'desc'), limit(100)], (r) => { txs = r; paint(); });
  return () => { u1(); u2(); };
}
