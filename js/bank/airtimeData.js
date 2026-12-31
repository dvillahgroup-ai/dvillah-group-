import { el, toast, friendlyError, showFieldErrors } from '../core/ui.js';
import { getState } from '../core/state.js';
import { naira, fmtDateTime } from '../core/format.js';
import { validate, rules } from '../core/validators.js';
import { watch, col, getOne } from '../data/repo.js';
import { where, orderBy, addDoc, serverTimestamp } from '../firebase-sdk.js';
import { badge, pageHead, modal, table, kv } from '../shared/kit.js';
import { showReceipt } from './receipts.js';
import { NETWORKS } from '../config.js';

export default async function render(c) {
  const s = getState(); const uid = s.user.uid; const un = [];
  const plansDoc = await getOne('settings', 'dataPlans').catch(() => null);
  const plans = plansDoc?.plans || [];
  let kind = 'airtime';
  const listBox = el('div'); const err = el('div'); const formBox = el('div');

  function build() {
    const network = el('select', { name: 'network', id: 'network' }, ...NETWORKS.map((n) => el('option', { value: n }, n)));
    const phone = el('input', { name: 'phone', id: 'phone', type: 'tel', inputmode: 'numeric', maxlength: '11', placeholder: '08012345678' });
    const amount = el('input', { name: 'amount', id: 'amount', type: 'number', min: '1' });
    const plan = el('select', { name: 'plan', id: 'plan' });
    const refreshPlans = () => {
      const opts = plans.filter((p) => p.network === network.value);
      plan.replaceChildren(...(opts.length ? opts.map((p) => el('option', { value: p.label + '|' + p.price }, `${p.label} - ${naira(p.price)}`)) : [el('option', { value: '' }, 'No plans configured for this network')]));
    };
    network.addEventListener('change', refreshPlans); refreshPlans();
    const form = el('form', { novalidate: true },
      el('div', { class: 'field' }, el('label', { for: 'network' }, kind === 'airtime' ? 'Network' : 'Data network'), network),
      el('div', { class: 'field' }, el('label', { for: 'phone' }, 'Phone number'), phone),
      kind === 'airtime' ? el('div', { class: 'field' }, el('label', { for: 'amount' }, 'Airtime amount (₦)'), amount) : el('div', { class: 'field' }, el('label', { for: 'plan' }, 'Data plan'), plan),
      err, el('button', { class: 'btn block', type: 'submit' }, 'Review purchase'));
    form.addEventListener('submit', (e) => {
      e.preventDefault(); err.className = ''; err.textContent = '';
      let label = null, amt = Number(amount.value);
      if (kind === 'data') { const [l, p] = (plan.value || '').split('|'); label = l || null; amt = Number(p); }
      const { ok, errors } = validate({ phone: phone.value, amount: kind === 'data' ? (label ? amt : '') : amount.value }, { phone: [rules.phone], amount: [(x) => rules.amount(x)] });
      if (!ok) { showFieldErrors(form, { ...(errors.phone ? { phone: errors.phone } : {}), ...(errors.amount ? { [kind === 'data' ? 'plan' : 'amount']: kind === 'data' ? 'Select a data plan.' : errors.amount } : {}) }); return; }
      const submit = el('button', { class: 'btn' }, 'Confirm purchase');
      const m = modal('Confirm purchase', el('div', {}, kv([['Type', kind === 'airtime' ? 'Airtime' : 'Data'], ['Network', network.value], ['Phone', phone.value], ['Plan', label || '-'], ['Amount', naira(amt)]]),
        el('p', { class: 'notice', style: 'margin-top:12px' }, 'Simulated: an admin will review this order. No payment is taken from your wallet.')),
        [el('button', { class: 'btn ghost', onclick: () => m.close() }, 'Back'), submit]);
      submit.onclick = async () => {
        submit.disabled = true; submit.textContent = 'Submitting...';
        try {
          const d = { uid, kind, network: network.value, phone: phone.value.trim(), amount: amt, status: 'pending', simulated: true, createdAt: serverTimestamp() };
          if (label) d.planLabel = label;
          await addDoc(col('airtimeOrders'), d);
          m.close(); form.reset(); toast('Order sent to admin (simulated).', 'success');
        } catch (ex) { m.close(); err.className = 'form-error'; err.textContent = friendlyError(ex); }
      };
    });
    formBox.replaceChildren(el('div', { class: 'tabs', style: 'margin-bottom:16px' },
      el('button', { class: 'tab ' + (kind === 'airtime' ? 'active' : ''), type: 'button', onclick: () => { kind = 'airtime'; build(); } }, 'Airtime'),
      el('button', { class: 'tab ' + (kind === 'data' ? 'active' : ''), type: 'button', onclick: () => { kind = 'data'; build(); } }, 'Data')), form);
  }
  build();
  c.append(el('div', { class: 'content' }, pageHead('Airtime & Data', 'Orders are reviewed by an admin (simulated delivery)'),
    el('div', { class: 'grid cols-2' }, el('div', { class: 'card' }, formBox), el('div', { class: 'card' }, el('h3', {}, 'My orders'), listBox))));
  un.push(watch('airtimeOrders', [where('uid', '==', uid), orderBy('createdAt', 'desc')], (rows) => {
    listBox.replaceChildren(table(['Date', 'Order', 'Amount', 'Payment status', ''], rows.map((o) => [fmtDateTime(o.createdAt), `${o.kind === 'data' ? 'Data' : 'Airtime'} ${o.network} ${o.phone}`, naira(o.amount), badge(o.status),
      el('button', { class: 'btn ghost small', onclick: () => showReceipt({ title: 'Order receipt', id: o.id, status: o.status, date: o.createdAt, amount: o.amount, rows: [['Type', o.kind], ['Network', o.network], ['Phone', o.phone], ['Plan', o.planLabel || '-']] }) }, 'Receipt')]), 'No orders yet.'));
  }));
  return () => un.forEach((x) => x());
}
