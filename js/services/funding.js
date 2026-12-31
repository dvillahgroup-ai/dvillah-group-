import { el, toast, emptyState } from '../core/ui.js';
import { getState } from '../core/state.js';
import { naira, fmtDate, fmtDateTime, isoDay, addDays } from '../core/format.js';
import { watch, list, ref } from '../data/repo.js';
import { submitPaymentRequest } from '../data/ledger.js';
import { where, orderBy, setDoc, serverTimestamp } from '../firebase-sdk.js';
import { badge, pageHead, table, formModal, confirmBox, progress, tabs, kv } from '../shared/kit.js';
import { FUNDING } from '../config.js';

const TOTAL_DAYS = FUNDING.groupSize * FUNDING.cycleDays;
const dayCount = (start) => {
  if (!start) return 0;
  const d = Math.floor((Date.now() - new Date(start + 'T00:00:00').getTime()) / 86400000) + 1;
  return Math.max(0, Math.min(TOTAL_DAYS, d));
};
const endOf = (g) => g.endDate || (g.startDate ? isoDay(addDays(new Date(g.startDate + 'T00:00:00'), TOTAL_DAYS - 1)) : null);
const d8 = (s) => (s ? fmtDate(new Date(s + 'T00:00:00')) : '-');

function groupPanel(g, me, s) {
  const un = [];
  let roster = [], payouts = [], paid = [];
  const box = el('div', { class: 'card plan' });
  const draw = () => {
    const mine = roster.find((r) => r.uid === s.user.uid) || me;
    const myPayout = payouts.find((p) => p.position === mine.position);
    const next = payouts.find((p) => p.status !== 'paid');
    const elapsed = dayCount(g.startDate);
    box.replaceChildren(
      el('div', { class: 'row-gap', style: 'justify-content:space-between' }, el('h3', {}, g.name || 'Funding group'), badge(g.status)),
      el('p', { class: 'muted' }, `${naira(g.dailyAmount)} daily · payout per cycle ${naira(FUNDING.payoutFor(g.dailyAmount))}`),
      kv([['Group start', g.startDate ? d8(g.startDate) : 'Not set'], ['Group completion', d8(endOf(g))],
        ['My payout position', mine.position ? '#' + mine.position : 'Not assigned yet'],
        ['My payout status', myPayout ? myPayout.status : 'Not scheduled'], ['My payout due', d8(myPayout?.dueDate)],
        ['Next group payout', next ? `Cycle ${next.cycleNumber}: ${next.recipientName} · ${d8(next.dueDate)}` : 'None scheduled'],
        ['My confirmed contributions', `${paid.length} days`]]),
      el('small', { class: 'muted' }, `Group progress: day ${elapsed} of ${TOTAL_DAYS}`), progress(elapsed, TOTAL_DAYS),
      el('h3', { style: 'margin-top:8px' }, 'Members in this group'),
      el('div', { class: 'pill-list' }, ...(roster.length ? [...roster].sort((a, b) => (a.position || 99) - (b.position || 99)).map((r) => el('span', {}, (r.position ? `#${r.position} ` : '') + r.displayName)) : [el('span', {}, 'Loading...')])),
      el('small', { class: 'faint' }, "Other members' payments and amounts are private."),
      el('h3', { style: 'margin-top:8px' }, 'Payout schedule'),
      table(['Cycle', 'Recipient', 'Due', 'Status'], payouts.map((p) => [p.cycleNumber, p.recipientName, d8(p.dueDate), badge(p.status)]), 'The admin has not published the schedule yet.'),
      g.status === 'closed' ? '' : el('button', { class: 'btn', onclick: () => formModal({
        title: `Pay ${naira(g.dailyAmount)} contribution`, intro: 'Submit your payment reference. An admin must confirm it.', submitLabel: 'Submit payment',
        fields: [{ name: 'reference', label: 'Payment reference', required: true }, { name: 'paymentDate', label: 'Payment date', type: 'date', value: isoDay(), required: true }],
        onSubmit: async (v) => { await submitPaymentRequest({ service: 'funding', amount: g.dailyAmount, reference: v.reference, paymentDate: v.paymentDate, groupId: g.id, memberDocId: `${g.id}_${s.user.uid}`, userName: s.profile?.fullName }); toast('Payment submitted for verification.', 'success'); }
      }) }, 'Submit daily contribution'));
  };
  un.push(watch('fundingMembers', [where('groupId', '==', g.id), where('status', '==', 'approved')], (r) => { roster = r; draw(); }));
  un.push(watch('fundingPayouts', [where('groupId', '==', g.id), orderBy('cycleNumber', 'asc')], (r) => { payouts = r; draw(); }));
  un.push(watch('fundingPayments', [where('uid', '==', s.user.uid), orderBy('createdAt', 'desc')], (r) => { paid = r.filter((p) => p.groupId === g.id); draw(); }));
  draw();
  return { node: box, stop: () => un.forEach((f) => f()) };
}

export default async function render(c) {
  const s = getState(); const uid = s.user.uid; const un = []; let panels = [];
  const groups = await list('fundingGroups');
  let mine = [];
  const availBox = el('div', { class: 'grid cols-2' }), mineBox = el('div', { class: 'grid' }), payBox = el('div');

  const drawAvail = () => {
    const open = groups.filter((g) => ['open', 'active'].includes(g.status) && !mine.some((m) => m.groupId === g.id));
    availBox.replaceChildren(...(open.length ? open.map((g) => el('div', { class: 'card plan' }, el('div', { class: 'row-gap', style: 'justify-content:space-between' }, el('h3', {}, g.name || 'Funding group'), badge(g.status)),
      el('div', { class: 'stat' }, naira(g.dailyAmount) + ' / day'),
      kv([['Group size', FUNDING.groupSize + ' members'], ['Start date', g.startDate ? d8(g.startDate) : 'To be announced'], ['Completion', d8(endOf(g))], ['Payout per cycle', naira(FUNDING.payoutFor(g.dailyAmount))]]),
      el('button', { class: 'btn', onclick: async () => {
        if (!(await confirmBox(`Request to join ${g.name || 'this group'} at ${naira(g.dailyAmount)} daily? An administrator must approve you.`, 'Send request'))) return;
        try { await setDoc(ref('fundingMembers', `${g.id}_${uid}`), { groupId: g.id, uid, displayName: s.profile?.fullName || 'Member', status: 'requested', createdAt: serverTimestamp() }); toast('Join request sent.', 'success'); }
        catch { toast('Could not send the request.', 'error'); }
      } }, 'Request to join'))) : [el('div', { class: 'card' }, emptyState('No groups available', 'New groups are created by the admin team.', '🔁'))]));
  };
  const drawMine = () => {
    panels.forEach((p) => p.stop()); panels = [];
    const nodes = mine.map((m) => {
      const g = groups.find((x) => x.id === m.groupId);
      if (m.status === 'approved' && g) { const p = groupPanel({ ...g }, m, s); panels.push(p); return p.node; }
      return el('div', { class: 'card' }, el('div', { class: 'row-gap', style: 'justify-content:space-between' }, el('h3', {}, g?.name || 'Funding group'), badge(m.status)),
        el('p', { class: 'muted' }, m.status === 'requested' ? 'Your request is awaiting administrator approval.' : 'Your request was not approved.'));
    });
    mineBox.replaceChildren(...(nodes.length ? nodes : [el('div', { class: 'card' }, emptyState('No groups yet', 'Request to join an available group.', '🔁'))]));
  };

  const content = el('div', { class: 'content' }, pageHead('Funding', 'Rotating contribution groups of ten members'));
  const wrap = el('div'); content.append(wrap); c.append(content);
  const stopTabs = tabs(wrap, [['My groups', (p) => { p.append(mineBox); }], ['Available groups', (p) => { p.append(availBox); }], ['Payment history', (p) => { p.append(el('div', { class: 'card' }, payBox)); }]]);
  un.push(watch('fundingMembers', [where('uid', '==', uid)], (r) => { mine = r; drawMine(); drawAvail(); }));
  un.push(watch('paymentRequests', [where('uid', '==', uid), where('service', '==', 'funding'), orderBy('createdAt', 'desc')], (r) => {
    payBox.replaceChildren(table(['Date', 'Group', 'Reference', 'Method', 'Status'], r.map((p) => [fmtDateTime(p.createdAt), groups.find((g) => g.id === p.groupId)?.name || '-', p.reference, p.method === 'cash' ? 'Cash' : 'Bank transfer', badge(p.status)]), 'No payments yet.'));
  }));
  drawAvail(); drawMine();
  return () => { stopTabs(); panels.forEach((p) => p.stop()); un.forEach((f) => f()); };
}
