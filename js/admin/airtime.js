import { el, toast, friendlyError } from '../core/ui.js';
import { naira, fmtDateTime } from '../core/format.js';
import { watch, getOne } from '../data/repo.js';
import { orderBy, limit } from '../firebase-sdk.js';
import { decide, adminWrite, stamp } from './actions.js';
import { badge, pageHead, table, tabs, formModal, confirmBox } from '../shared/kit.js';
import { NETWORKS } from '../config.js';

export default function render(c) {
  const root = el('div', { class: 'content' }, pageHead('Airtime & Data monitoring', 'Send the airtime or data through your authorised provider, then tap Approve'));
  c.append(root);
  const run = async (fn) => { try { await fn(); toast('Updated.', 'success'); } catch (e) { toast(friendlyError(e), 'error'); } };
  return tabs(root, [
    ['Orders', (p) => {
      const box = el('div', { class: 'card' }); p.append(box);
      return watch('airtimeOrders', [orderBy('createdAt', 'desc'), limit(300)], (r) => {
        r.sort((a, b) => (a.status === 'pending' ? 0 : 1) - (b.status === 'pending' ? 0 : 1));
        box.replaceChildren(el('p', { class: 'muted' }, `${r.filter((o) => o.status === 'pending').length} waiting for approval`), table(['Date', 'Type', 'Network', 'Phone', 'Plan', 'Amount', 'Status', ''], r.map((o) => [fmtDateTime(o.createdAt), o.kind, o.network, o.phone, o.planLabel || '-', naira(o.amount), badge(o.status),
          o.status === 'pending' ? el('div', { class: 'row-gap', style: 'flex-wrap:nowrap' },
            el('button', { class: 'btn ok small', onclick: async () => { if (await confirmBox(`Have you sent ${o.kind === 'data' ? o.planLabel : naira(o.amount) + ' airtime'} to ${o.phone} (${o.network})?`, 'Approve')) run(() => decide('airtimeOrders', o.id, 'simulated_delivered', { withNote: false, title: `${o.kind === 'data' ? 'Data' : 'Airtime'} order approved`, body: `Your ${o.network} order for ${o.phone} was approved.` })); } }, 'Approve'),
            el('button', { class: 'btn danger small', onclick: () => run(() => decide('airtimeOrders', o.id, 'failed', { withNote: false, title: 'Order could not be completed', body: `Your ${o.network} order for ${o.phone} failed.` })) }, 'Fail')) : '']), 'No orders yet.'));
      });
    }],
    ['Data plans', async (p) => {
      const box = el('div', { class: 'card' }); p.append(box);
      const load = async () => {
        const plans = (await getOne('settings', 'dataPlans').catch(() => null))?.plans || [];
        const save = (arr, action) => adminWrite('settings', 'dataPlans', { plans: arr, updatedAt: stamp() }, action, { count: arr.length }, { merge: true });
        box.replaceChildren(el('p', { class: 'muted' }, 'Define the data plans members can choose. Prices are set by you.'),
          el('button', { class: 'btn', onclick: () => formModal({ title: 'Add data plan', submitLabel: 'Add plan', fields: [{ name: 'network', label: 'Network', type: 'select', options: NETWORKS.map((n) => [n, n]) }, { name: 'label', label: 'Plan name (e.g. size and validity)', required: true }, { name: 'price', label: 'Price (₦)', type: 'number', required: true, attrs: { min: '1' } }],
            onSubmit: async (v) => { await save([...plans, { network: v.network, label: v.label, price: Number(v.price) }], 'airtime.plan_added'); load(); } }) }, 'Add plan'),
          table(['Network', 'Plan', 'Price', ''], plans.map((x, i) => [x.network, x.label, naira(x.price), el('button', { class: 'btn danger small', onclick: () => run(async () => { await save(plans.filter((_, j) => j !== i), 'airtime.plan_removed'); load(); }) }, 'Remove')]), 'No data plans configured.'));
      };
      await load();
    }]
  ]);
}
