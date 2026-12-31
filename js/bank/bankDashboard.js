import { el, emptyState } from '../core/ui.js';
import { getState } from '../core/state.js';
import { naira, fmtDateTime } from '../core/format.js';
import { watch, watchOne } from '../data/repo.js';
import { where, orderBy, limit } from '../firebase-sdk.js';
import { pageHead, kv } from '../shared/kit.js';
import { APP } from '../config.js';

export default function render(c) {
  const s = getState(); const uid = s.user.uid; const un = [];
  let hidden = false, bal = 0;
  const amt = el('div', { class: 'amount' }, '...');
  const paint = () => { amt.textContent = hidden ? '₦ ••••••' : naira(bal); eye.textContent = hidden ? 'Show' : 'Hide'; };
  const eye = el('button', { class: 'btn ghost small', style: 'color:#fff;border-color:rgba(255,255,255,.4)', onclick: () => { hidden = !hidden; paint(); } }, 'Hide');
  const txBox = el('div'); const annBox = el('div');

  c.append(el('div', { class: 'content' },
    pageHead('Dvillah Bank', 'Your simulated wallet and account activity'),
    el('p', { class: 'notice' }, APP.simulationNotice),
    el('div', { class: 'card balance-card' }, el('div', { class: 'row-gap', style: 'justify-content:space-between' }, el('span', {}, 'Wallet balance (simulated)'), eye), amt,
      el('small', { style: 'opacity:.8' }, 'Separate from your Dvillah Services records.')),
    el('div', { class: 'quick' },
      el('a', { href: '#/app/send' }, el('span', { class: 'ic' }, '↗️'), 'Send money'),
      el('a', { href: '#/app/receive' }, el('span', { class: 'ic' }, '⬇️'), 'Receive'),
      el('a', { href: '#/app/airtime' }, el('span', { class: 'ic' }, '📱'), 'Airtime & Data'),
      el('a', { href: '#/app/history' }, el('span', { class: 'ic' }, '🧾'), 'History')),
    annBox,
    el('div', { class: 'grid cols-2' },
      el('div', { class: 'card' }, el('h3', {}, 'Recent transactions'), txBox, el('a', { href: '#/app/history' }, 'View all')),
      el('div', { class: 'card' }, el('h3', {}, 'Account information'),
        kv([['Name', s.profile?.fullName], ['Email', s.user.email], ['Phone', s.profile?.phone], ['Member ID', uid.slice(0, 8).toUpperCase()], ['Wallet type', 'Simulated ledger (NGN)'], ['Status', s.profile?.status || 'active']])))));

  un.push(watchOne('bankAccounts', uid, (a) => { bal = a?.balance || 0; paint(); }));
  un.push(watch('bankTransactions', [where('uid', '==', uid), orderBy('createdAt', 'desc'), limit(5)], (rows) => {
    txBox.replaceChildren(...(rows.length ? rows.map((t) => el('div', { class: 'list-row' }, el('div', {}, el('strong', {}, t.description || t.type), el('div', { class: 'faint', style: 'font-size:.8rem' }, fmtDateTime(t.createdAt))),
      el('strong', {}, (t.type === 'credit' ? '+' : '-') + naira(t.amount)))) : [emptyState('No transactions yet', 'Credits appear here after an admin confirms your payment.', '🧾')]));
  }));
  un.push(watch('announcements', [where('active', '==', true), orderBy('createdAt', 'desc'), limit(3)], (rows) => {
    annBox.replaceChildren(...rows.map((a) => el('div', { class: 'card' }, el('h3', {}, '📣 ' + a.title), el('p', { class: 'muted' }, a.body))));
  }));
  paint();
  return () => un.forEach((f) => f());
}
