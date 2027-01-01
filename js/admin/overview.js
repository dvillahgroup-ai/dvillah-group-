import { el } from '../core/ui.js';
import { naira } from '../core/format.js';
import { list } from '../data/repo.js';
import { where } from '../firebase-sdk.js';
import { pageHead, kv } from '../shared/kit.js';
import { sum } from './common.js';

export default async function render(c) {
  const body = el('div', { class: 'grid' });
  const refreshBtn = el('button', { class: 'btn ghost', type: 'button' }, 'Refresh');
  const link = (href, text) => el('a', { href: '#' + href }, text);

  const load = async () => {
    body.replaceChildren(el('p', { class: 'muted' }, 'Loading...'));
    const [users, bank, sav, foodPay, foodMem, fundPay, payouts, groups, pend, wd, tr, air] = await Promise.all([
      list('users'), list('bankAccounts'), list('savingsAccounts'), list('foodPayments'), list('foodMembers'),
      list('fundingPayments'), list('fundingPayouts'), list('fundingGroups'),
      list('paymentRequests', where('status', '==', 'pending')), list('withdrawalRequests'), list('transferRequests'), list('airtimeOrders')]);
    const open = (r) => r.filter((x) => ['pending', 'processing'].includes(x.status)).length;
    const contributed = sum(fundPay, (x) => x.amount); const paidOut = sum(payouts, (x) => x.amount);

    const queue = el('div', { class: 'card' }, el('h3', {}, 'Needs attention'),
      el('div', { class: 'kv' },
        el('div', { class: 'kv-row' }, link('/admin/payments', 'Payments awaiting confirmation'), el('strong', {}, String(pend.length))),
        el('div', { class: 'kv-row' }, link('/admin/withdrawals', 'Savings withdrawals to process'), el('strong', {}, String(open(wd)))),
        el('div', { class: 'kv-row' }, link('/admin/transfers', 'Bank transfers to process'), el('strong', {}, String(open(tr)))),
        el('div', { class: 'kv-row' }, link('/admin/airtime', 'Airtime & data orders pending'), el('strong', {}, String(air.filter((x) => x.status === 'pending').length)))));

    const funds = el('div', { class: 'card' }, el('h3', {}, 'Customer funds (records)'),
      kv([['Dvillah Bank wallets (simulated)', naira(sum(bank, (x) => x.balance))],
        ['Savings balances', naira(sum(sav, (x) => x.balance))],
        ['Food Supply contributions confirmed', naira(sum(foodPay, (x) => x.amount))],
        ['Funding contributions confirmed', naira(contributed)],
        ['Funding payouts recorded', naira(paidOut)],
        ['Funding contributions not yet paid out', naira(contributed - paidOut)]]),
      el('p', { class: 'faint', style: 'margin-top:8px;font-size:.85rem' }, 'Each line comes from its own separate ledger. They are deliberately not added into one total, so nothing is counted twice.'));

    const company = el('div', { class: 'card' }, el('h3', {}, 'Company funds'),
      el('p', { class: 'muted' }, 'This app does not hold or track company money. It only keeps customer records. Company accounts and real cash are managed outside the app.'));

    const people = el('div', { class: 'card' }, el('h3', {}, 'People and groups'),
      kv([['Registered customers', String(users.length)], ['Active Food Supply members', String(foodMem.filter((m) => m.status === 'active').length)],
        ['Funding groups', String(groups.length)]]));

    body.replaceChildren(queue, funds, company, people);
  };
  refreshBtn.addEventListener('click', () => load().catch(() => body.replaceChildren(el('p', { class: 'muted' }, 'Could not load the overview. Try again.'))));
  c.append(el('div', { class: 'content' }, pageHead('Overview', 'Live summary of the platform. Bank and services stay separate.', refreshBtn), body));
  await load().catch((e) => { console.error(e); body.replaceChildren(el('p', { class: 'muted' }, 'Could not load the overview. Try again.')); });
}
