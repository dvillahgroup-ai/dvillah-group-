import { el, toast } from '../core/ui.js';
import { naira, fmtDateTime } from '../core/format.js';
import { watch } from '../data/repo.js';
import { orderBy, limit } from '../firebase-sdk.js';
import { pageHead, table, badge, formModal, confirmBox } from '../shared/kit.js';
import { reviewWithdrawal } from '../data/ledger.js';
import { userMap } from './actions.js';
import { actBtn, nameOf, select, toolbar } from './common.js';

export default async function render(c) {
  const users = await userMap().catch(() => ({}));
  let rows = [];
  const box = el('div');
  const status = select([['open', 'Needs action'], ['completed', 'Completed'], ['rejected', 'Rejected'], ['all', 'All']], 'open');

  const reject = (w) => formModal({
    title: 'Reject withdrawal', intro: `${w.userName || ''} · ${naira(w.amount)}`,
    fields: [{ name: 'note', label: 'Reason (shown to the member)', type: 'textarea', required: true }],
    submitLabel: 'Reject withdrawal',
    onSubmit: async (v) => { await reviewWithdrawal(w.id, 'rejected', v.note); toast('Withdrawal rejected.', 'success'); }
  });

  const complete = async (w) => {
    const ok = await confirmBox(`Mark ${naira(w.amount)} as paid to ${w.userName || 'the member'}? This lowers their savings balance. Do this only after the payout has really been made outside the app.`, 'Yes, payout made');
    if (!ok) return;
    await reviewWithdrawal(w.id, 'completed');
    toast('Withdrawal completed.', 'success');
  };

  const paint = () => {
    const shown = rows.filter((r) => status.value === 'all' ? true : status.value === 'open' ? ['pending', 'processing'].includes(r.status) : r.status === status.value);
    box.replaceChildren(table(['Requested', 'Member', 'Amount', 'Note', 'Status', ''],
      shown.map((w) => [fmtDateTime(w.createdAt), w.userName || nameOf(users, w.uid), naira(w.amount), w.note || '-', badge(w.status),
        ['pending', 'processing'].includes(w.status) ? el('div', { class: 'row-gap' },
          w.status === 'pending' ? actBtn('Start processing', async () => { await reviewWithdrawal(w.id, 'processing'); toast('Marked as processing.', 'success'); }, 'btn ghost small') : '',
          actBtn('Complete', () => complete(w)), actBtn('Reject', async () => reject(w), 'btn ghost small')) : '']),
      'No withdrawal requests here.'));
  };
  status.addEventListener('change', paint);

  c.append(el('div', { class: 'content' },
    pageHead('Savings withdrawals', 'Members may withdraw part or all of their savings at any time. Requests are processed within one day, with no fees.'),
    el('div', { class: 'card' }, toolbar(status), box)));
  return watch('withdrawalRequests', [orderBy('createdAt', 'desc'), limit(300)], (r) => { rows = r; paint(); });
}
