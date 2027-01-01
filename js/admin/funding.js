import { el, toast } from '../core/ui.js';
import { naira, fmtDate, fmtDateTime, addDays } from '../core/format.js';
import { watch } from '../data/repo.js';
import { orderBy, limit } from '../firebase-sdk.js';
import { pageHead, table, badge, formModal, confirmBox, tabs } from '../shared/kit.js';
import { userMap, adminWrite, stamp } from './actions.js';
import { openCashForm } from './cashForm.js';
import { openFollowUp, showHistory } from './followUp.js';
import { actBtn, nameOf, select, toolbar, userOptions, dayDiff } from './common.js';

const MAX = 10;

export default async function render(c) {
  const users = await userMap().catch(() => ({}));
  const shell = el('div', { class: 'content' }, pageHead('Funding', 'Groups of 10 members. Each ten-day cycle pays out 100 times the daily contribution. Everyone keeps contributing after their payout.'));
  c.append(shell);
  let groups = []; let members = []; let pays = []; let payouts = [];
  let groupId = '';

  const groupForm = (g) => formModal({
    title: g ? 'Edit group' : 'New funding group', submitLabel: 'Save group',
    fields: [
      { name: 'name', label: 'Group name', value: g?.name || '', required: true },
      ...(g ? [] : [{ name: 'dailyAmount', label: 'Daily contribution per member (₦)', type: 'number', required: true, attrs: { min: '1' } }]),
      { name: 'startDate', label: 'Start date', type: 'date', value: g?.startDate || '', required: true },
      { name: 'status', label: 'Status', type: 'select', value: g?.status || 'open', options: [['open', 'Open (adding members)'], ['active', 'Active'], ['closed', 'Closed']] }],
    onSubmit: async (v) => {
      if (g) {
        await adminWrite('fundingGroups', g.id, { name: v.name, startDate: v.startDate, status: v.status, updatedAt: stamp() }, 'funding.group_updated', { name: v.name, status: v.status });
      } else {
        const daily = Number(v.dailyAmount);
        if (!(daily > 0)) throw new Error('Enter a valid daily amount.');
        await adminWrite('fundingGroups', null, { name: v.name, dailyAmount: daily, payoutAmount: daily * 100, cycleDays: 10, maxMembers: MAX, startDate: v.startDate, status: v.status, createdAt: stamp(), updatedAt: stamp() },
          'funding.group_created', { name: v.name, dailyAmount: daily }, { create: true });
      }
      toast('Group saved.', 'success');
    }
  });

  const approvedIn = (gid) => members.filter((m) => m.groupId === gid && m.status === 'approved');
  const posTaken = (gid, pos, exceptId) => members.some((m) => m.groupId === gid && m.status === 'approved' && Number(m.position) === pos && m.id !== exceptId);

  const assign = (m, g) => formModal({
    title: `Approve / set position · ${m.displayName || nameOf(users, m.uid)}`, submitLabel: 'Save',
    fields: [{ name: 'position', label: `Payout position (1 to ${MAX})`, type: 'number', value: m.position || '', required: true, attrs: { min: '1', max: String(MAX) } }],
    onSubmit: async (v) => {
      const pos = Number(v.position);
      if (!Number.isInteger(pos) || pos < 1 || pos > MAX) throw new Error(`Position must be a whole number from 1 to ${MAX}.`);
      if (posTaken(g.id, pos, m.id)) throw new Error('That position is already taken in this group.');
      if (m.status !== 'approved' && approvedIn(g.id).length >= MAX) throw new Error('This group already has 10 members.');
      await adminWrite('fundingMembers', m.id, { status: 'approved', position: pos, updatedAt: stamp() }, 'funding.member_approved', { groupId: g.id, uid: m.uid, position: pos });
      toast('Member saved.', 'success');
    }
  });

  const addMember = (g) => formModal({
    title: `Add member to ${g.name}`, submitLabel: 'Add member',
    fields: [
      { name: 'uid', label: 'Customer', type: 'select', options: userOptions(users), required: true },
      { name: 'position', label: `Payout position (1 to ${MAX})`, type: 'number', required: true, attrs: { min: '1', max: String(MAX) } }],
    onSubmit: async (v) => {
      const pos = Number(v.position); const u = users[v.uid];
      if (!u) throw new Error('Customer not found.');
      if (!Number.isInteger(pos) || pos < 1 || pos > MAX) throw new Error(`Position must be a whole number from 1 to ${MAX}.`);
      if (posTaken(g.id, pos)) throw new Error('That position is already taken in this group.');
      if (approvedIn(g.id).length >= MAX) throw new Error('This group already has 10 members.');
      const id = `${g.id}_${u.id}`;
      if (members.some((m) => m.id === id)) throw new Error('This customer is already in the group. Use Approve / position on their row.');
      await adminWrite('fundingMembers', id, { groupId: g.id, uid: u.id, displayName: u.fullName || u.email, status: 'approved', position: pos, createdAt: stamp(), updatedAt: stamp() },
        'funding.member_added', { groupId: g.id, uid: u.id, position: pos }, { create: true });
      toast('Member added.', 'success');
    }
  });

  const recordPayout = async (m, g) => {
    if (payouts.some((p) => p.groupId === g.id && p.uid === m.uid)) throw new Error('A payout is already recorded for this member.');
    const amount = Number(g.dailyAmount) * 100;
    const ok = await confirmBox(`Record a payout of ${naira(amount)} for ${m.displayName || nameOf(users, m.uid)} (position ${m.position})? Do this only after the payout has really been handed over outside the app. The member keeps contributing afterwards.`, 'Yes, record payout');
    if (!ok) return;
    await adminWrite('fundingPayouts', null, { groupId: g.id, uid: m.uid, userName: m.displayName || nameOf(users, m.uid), position: m.position, amount, createdAt: stamp() },
      'funding.payout_recorded', { groupId: g.id, uid: m.uid, amount }, { create: true });
    toast('Payout recorded.', 'success');
  };

  tabs(shell, [
    ['Groups', async (panel) => {
      const box = el('div');
      panel.append(el('div', { class: 'card' }, el('div', { class: 'row-gap' }, el('button', { class: 'btn', type: 'button', onclick: () => groupForm() }, 'New group')), box));
      const paint = () => box.replaceChildren(table(['Group', 'Daily amount', 'Cycle payout', 'Start', 'Members', 'Status', ''],
        groups.map((g) => [g.name, naira(g.dailyAmount), naira(Number(g.dailyAmount) * 100), g.startDate || '-', `${approvedIn(g.id).length} / ${MAX}`, badge(g.status), actBtn('Edit', async () => groupForm(g), 'btn ghost small')]), 'No groups yet. Create one.'));
      const a = watch('fundingGroups', [], (r) => { groups = r; if (!groupId && r[0]) groupId = r[0].id; paint(); });
      const b = watch('fundingMembers', [], (r) => { members = r; paint(); });
      return () => { a(); b(); };
    }],
    ['Members & follow-up', async (panel) => {
      const box = el('div'); const sel = el('select', {});
      const bar = el('div');
      panel.append(el('div', { class: 'card' }, bar, box));
      const paint = () => {
        sel.replaceChildren(...groups.map((g) => el('option', { value: g.id, selected: g.id === groupId }, g.name)));
        const g = groups.find((x) => x.id === groupId);
        bar.replaceChildren(toolbar(sel, el('button', { class: 'btn', type: 'button', onclick: () => g && addMember(g) }, 'Add member')));
        if (!g) { box.replaceChildren(el('p', { class: 'muted' }, 'Create a group first.')); return; }
        const start = g.startDate ? new Date(g.startDate + 'T00:00:00') : null;
        const elapsed = start ? Math.max(0, dayDiff(start, new Date()) + 1) : 0;
        const rows = members.filter((m) => m.groupId === g.id).sort((x, y) => (x.position || 99) - (y.position || 99));
        box.replaceChildren(table(['Pos.', 'Member', 'Status', 'Paid days', 'Days due', 'Behind', 'Payout due', ''],
          rows.map((m) => {
            const paid = pays.filter((p) => p.groupId === g.id && p.uid === m.uid).length;
            const behind = m.status === 'approved' ? Math.max(0, elapsed - paid) : 0;
            const done = payouts.some((p) => p.groupId === g.id && p.uid === m.uid);
            const due = start && m.position ? fmtDate(addDays(start, Number(m.position) * 10 - 1)) : '-';
            const u = users[m.uid] || { id: m.uid, fullName: m.displayName };
            return [m.position || '-', m.displayName || nameOf(users, m.uid), badge(m.status), paid, elapsed, behind, done ? 'Paid out' : due,
              m.status === 'approved' ? el('div', { class: 'row-gap' },
                actBtn('Position', async () => assign(m, g), 'btn ghost small'),
                actBtn('Cash payment', async () => openCashForm({ id: u.id, fullName: u.fullName || m.displayName }, 'funding'), 'btn ghost small'),
                actBtn('Follow-up', async () => openFollowUp({ service: 'funding', uid: m.uid, userName: m.displayName, memberDocId: m.id, groupId: g.id }), 'btn ghost small'),
                actBtn('History', () => showHistory(m.displayName || 'Member', m.id, pays.filter((p) => p.groupId === g.id && p.uid === m.uid).map((p) => ({ createdAt: p.createdAt, amount: naira(p.amount), method: p.method }))), 'btn ghost small'),
                done ? '' : actBtn('Record payout', () => recordPayout(m, g))) : actBtn('Approve', async () => assign(m, g))];
          }), 'No members in this group yet.'));
      };
      sel.addEventListener('change', () => { groupId = sel.value; paint(); });
      const a = watch('fundingGroups', [], (r) => { groups = r; if (!groupId && r[0]) groupId = r[0].id; paint(); });
      const b = watch('fundingMembers', [], (r) => { members = r; paint(); });
      const d = watch('fundingPayments', [], (r) => { pays = r; paint(); });
      const e = watch('fundingPayouts', [], (r) => { payouts = r; paint(); });
      return () => { a(); b(); d(); e(); };
    }],
    ['Payments', async (panel) => {
      const box = el('div'); panel.append(el('div', { class: 'card' }, box));
      return watch('fundingPayments', [orderBy('createdAt', 'desc'), limit(200)], (r) => { box.replaceChildren(table(['Date', 'Member', 'Group', 'Amount', 'Method'],
        r.map((p) => [fmtDateTime(p.createdAt), nameOf(users, p.uid), groups.find((g) => g.id === p.groupId)?.name || p.groupId, naira(p.amount), p.method === 'cash' ? 'Cash' : 'Bank transfer']), 'No confirmed payments yet.')); });
    }],
    ['Payouts', async (panel) => {
      const box = el('div'); panel.append(el('div', { class: 'card' }, box));
      return watch('fundingPayouts', [orderBy('createdAt', 'desc'), limit(200)], (r) => { box.replaceChildren(table(['Date', 'Member', 'Group', 'Position', 'Amount'],
        r.map((p) => [fmtDateTime(p.createdAt), p.userName || nameOf(users, p.uid), groups.find((g) => g.id === p.groupId)?.name || p.groupId, p.position, naira(p.amount)]), 'No payouts recorded yet.')); });
    }]
  ]);
}
