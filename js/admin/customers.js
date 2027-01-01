import { el, toast } from '../core/ui.js';
import { fmtDate, naira } from '../core/format.js';
import { watch, getOne } from '../data/repo.js';
import { orderBy } from '../firebase-sdk.js';
import { auth } from '../firebase-init.js';
import { pageHead, table, badge, modal, kv, confirmBox } from '../shared/kit.js';
import { adminWrite, stamp } from './actions.js';
import { openCashForm } from './cashForm.js';
import { actBtn, select, toolbar } from './common.js';

export default function render(c) {
  let rows = [];
  const box = el('div');
  const q = el('input', { placeholder: 'Search name, email or phone' });
  const st = select([['all', 'All'], ['active', 'Active'], ['suspended', 'Suspended']], 'all');

  const details = async (u) => {
    const [bank, sav] = await Promise.all([getOne('bankAccounts', u.id).catch(() => null), getOne('savingsAccounts', u.id).catch(() => null)]);
    modal(u.fullName || 'Customer', kv([['Email', u.email], ['Phone', u.phone], ['Status', u.status], ['Joined', fmtDate(u.createdAt)],
      ['Bank wallet (simulated)', bank ? naira(bank.balance) : 'Not opened'], ['Savings balance', sav ? naira(sav.balance) : 'Not opened']]));
  };
  const toggle = async (u) => {
    if (u.id === auth.currentUser.uid) throw new Error('You cannot change your own status.');
    const next = u.status === 'suspended' ? 'active' : 'suspended';
    if (!(await confirmBox(`${next === 'suspended' ? 'Suspend' : 'Reactivate'} ${u.fullName}?`, 'Yes'))) return;
    await adminWrite('users', u.id, { status: next, updatedAt: stamp() }, `user.${next}`, { uid: u.id });
    toast(`Customer ${next}.`, 'success');
  };
  const paint = () => {
    const t = q.value.toLowerCase();
    const shown = rows.filter((u) => (st.value === 'all' || (u.status || 'active') === st.value) && `${u.fullName} ${u.email} ${u.phone}`.toLowerCase().includes(t));
    box.replaceChildren(table(['Name', 'Email', 'Phone', 'Status', 'Joined', ''],
      shown.map((u) => [u.fullName, u.email, u.phone, badge(u.status || 'active'), fmtDate(u.createdAt),
        el('div', { class: 'row-gap' }, actBtn('Details', () => details(u), 'btn ghost small'),
          actBtn('Cash payment', async () => openCashForm({ id: u.id, fullName: u.fullName }), 'btn ghost small'),
          actBtn(u.status === 'suspended' ? 'Reactivate' : 'Suspend', () => toggle(u), 'btn ghost small'))]), 'No customers found.'));
  };
  q.addEventListener('input', paint); st.addEventListener('change', paint);
  c.append(el('div', { class: 'content' }, pageHead('Customers', 'Everyone registered on the platform.'), el('div', { class: 'card' }, toolbar(q, st), box)));
  return watch('users', [orderBy('createdAt', 'desc')], (r) => { rows = r; paint(); });
}
