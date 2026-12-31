import { el, toast, friendlyError } from '../core/ui.js';
import { naira, fmtDateTime } from '../core/format.js';
import { watch } from '../data/repo.js';
import { where } from '../firebase-sdk.js';
import { decide } from './actions.js';
import { pageHead, confirmBox } from '../shared/kit.js';

export default function render(c) {
  const un = []; const cards = el('div', { class: 'grid cols-3' }), air = el('div', { class: 'card' });
  const counts = { pay: 0, wd: 0, tr: 0, join: 0, chat: 0 };
  const paint = () => {
    const tile = (href, icon, label, n) => el('a', { class: 'card tile', href }, el('div', { style: 'font-size:1.5rem' }, icon), el('div', { class: 'stat' }, String(n)), el('small', { class: 'muted' }, label));
    cards.replaceChildren(tile('#/admin/payments', '🧾', 'Payments awaiting verification', counts.pay), tile('#/admin/withdrawals', '📤', 'Withdrawals to process', counts.wd), tile('#/admin/transfers', '↗️', 'Transfer requests', counts.tr), tile('#/admin/funding', '🔁', 'Funding join requests', counts.join), tile('#/admin/chat', '💬', 'Conversations awaiting reply', counts.chat));
  };
  const count = (name, key, cons) => un.push(watch(name, cons, (r) => { counts[key] = r.length; paint(); }));
  count('paymentRequests', 'pay', [where('status', '==', 'pending')]);
  count('withdrawalRequests', 'wd', [where('status', '==', 'pending')]);
  count('transferRequests', 'tr', [where('status', '==', 'pending')]);
  count('fundingMembers', 'join', [where('status', '==', 'requested')]);
  count('chatThreads', 'chat', [where('lastSender', '==', 'member'), where('status', '==', 'open')]);
  un.push(watch('airtimeOrders', [where('status', '==', 'pending')], (r) => {
    air.replaceChildren(el('h3', {}, `📱 Airtime & Data orders (${r.length})`), ...(r.length ? r.map((o) => el('div', { class: 'list-row' },
      el('div', {}, el('strong', {}, `${o.kind === 'data' ? 'Data ' + (o.planLabel || '') : 'Airtime'} · ${o.network}`), el('div', { class: 'muted' }, `${o.phone} · ${naira(o.amount)}`), el('small', { class: 'faint' }, fmtDateTime(o.createdAt))),
      el('button', { class: 'btn ok small', onclick: async () => { if (!(await confirmBox(`Have you sent it to ${o.phone}? Approve to notify the member.`, 'Approve'))) return;
        try { await decide('airtimeOrders', o.id, 'simulated_delivered', { withNote: false, title: 'Order approved', body: `Your ${o.network} order for ${o.phone} was approved.` }); toast('Approved.', 'success'); } catch (e) { toast(friendlyError(e), 'error'); } } }, 'Approve'))) : [el('p', { class: 'muted' }, 'No orders waiting.')]));
  }));
  c.append(el('div', { class: 'content' }, pageHead('Admin notifications', 'Live items that need attention'), cards, air));
  paint();
  return () => un.forEach((f) => f());
}
