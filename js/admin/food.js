import { el, toast } from '../core/ui.js';
import { naira, fmtDate, fmtDateTime, toDate, addDays } from '../core/format.js';
import { watch } from '../data/repo.js';
import { orderBy, limit } from '../firebase-sdk.js';
import { FOOD } from '../config.js';
import { pageHead, table, badge, formModal, tabs, progress } from '../shared/kit.js';
import { userMap, adminWrite, stamp } from './actions.js';
import { openCashForm } from './cashForm.js';
import { openFollowUp, showHistory } from './followUp.js';
import { actBtn, nameOf, dayDiff } from './common.js';

export default async function render(c) {
  const users = await userMap().catch(() => ({}));
  const shell = el('div', { class: 'content' }, pageHead('Food Supply', `Each confirmed ${naira(FOOD.dailyAmount)} payment counts as one contribution day. Missed days only extend that member's own completion date.`));
  c.append(shell);
  let plans = []; let pays = [];

  const planForm = (p) => formModal({
    title: p ? 'Edit plan' : 'New plan', submitLabel: 'Save plan',
    fields: [
      { name: 'name', label: 'Plan name', value: p?.name || '', required: true },
      { name: 'days', label: 'Contribution days', type: 'select', value: p?.days || 30, options: [[30, '30 days'], [90, '90 days'], [180, '180 days']] },
      { name: 'active', label: 'Open for joining', type: 'select', value: p ? (p.active ? 'yes' : 'no') : 'yes', options: [['yes', 'Yes'], ['no', 'No']] },
      { name: 'description', label: 'Description (shown before joining)', type: 'textarea', value: p?.description || '' }],
    onSubmit: async (v) => {
      const d = { name: v.name, days: Number(v.days), active: v.active === 'yes', dailyAmount: FOOD.dailyAmount, description: v.description, updatedAt: stamp() };
      if (p) await adminWrite('foodPlans', p.id, d, 'foodplan.updated', { name: v.name, days: d.days });
      else await adminWrite('foodPlans', null, { ...d, createdAt: stamp() }, 'foodplan.created', { name: v.name, days: d.days }, { create: true });
      toast('Plan saved.', 'success');
    }
  });

  const packageForm = (p) => formModal({
    title: p ? 'Edit package' : 'New package', submitLabel: 'Save package',
    fields: [
      { name: 'title', label: 'Package title', value: p?.title || '', required: true },
      { name: 'planId', label: 'Plan', type: 'select', value: p?.planId || '', options: [['', 'Any plan'], ...plans.map((x) => [x.id, x.name])] },
      { name: 'contents', label: 'What the member receives', type: 'textarea', value: p?.contents || '', required: true },
      { name: 'active', label: 'Visible to members', type: 'select', value: p ? (p.active ? 'yes' : 'no') : 'yes', options: [['yes', 'Yes'], ['no', 'No']] }],
    onSubmit: async (v) => {
      const d = { title: v.title, planId: v.planId || null, contents: v.contents, active: v.active === 'yes', updatedAt: stamp() };
      if (p) await adminWrite('foodPackages', p.id, d, 'foodpackage.updated', { title: v.title });
      else await adminWrite('foodPackages', null, { ...d, createdAt: stamp() }, 'foodpackage.created', { title: v.title }, { create: true });
      toast('Package saved.', 'success');
    }
  });

  tabs(shell, [
    ['Members', async (panel) => {
      const box = el('div'); let rows = [];
      const paint = () => {
        const today = new Date();
        box.replaceChildren(table(['Member', 'Plan', 'Progress', 'Days behind', 'Expected finish', 'Status', ''],
          rows.map((m) => {
            const start = toDate(m.createdAt) || today;
            const elapsed = Math.max(0, dayDiff(start, today) + 1);
            const behind = m.status === 'active' ? Math.max(0, Math.min(m.requiredDays, elapsed) - (m.confirmedDays || 0)) : 0;
            const finish = addDays(start, m.requiredDays + behind - 1);
            const u = users[m.uid] || { id: m.uid, fullName: m.userName };
            return [m.userName || nameOf(users, m.uid), m.planName, el('div', {}, `${m.confirmedDays || 0} / ${m.requiredDays}`, progress(m.confirmedDays || 0, m.requiredDays)),
              behind ? String(behind) : '0', fmtDate(finish), badge(m.status),
              m.status === 'active' ? el('div', { class: 'row-gap' },
                actBtn('Cash payment', async () => openCashForm({ id: u.id, fullName: u.fullName || m.userName }, 'food'), 'btn ghost small'),
                actBtn('Follow-up', async () => openFollowUp({ service: 'food', uid: m.uid, userName: m.userName, memberDocId: m.id }), 'btn ghost small'),
                actBtn('History', () => showHistory(m.userName || 'Member', m.id, pays.filter((p) => p.memberDocId === m.id).map((p) => ({ createdAt: p.createdAt, amount: naira(p.amount), method: p.method }))), 'btn ghost small')) : ''];
          }), 'No Food Supply members yet.'));
      };
      panel.append(el('div', { class: 'card' }, box));
      const a = watch('foodMembers', [], (r) => { rows = r; paint(); });
      const b = watch('foodPayments', [], (r) => { pays = r; paint(); });
      return () => { a(); b(); };
    }],
    ['Plans', async (panel) => {
      const box = el('div');
      panel.append(el('div', { class: 'card' }, el('div', { class: 'row-gap' }, el('button', { class: 'btn', type: 'button', onclick: () => planForm() }, 'New plan')), box));
      return watch('foodPlans', [], (r) => { plans = r; box.replaceChildren(table(['Plan', 'Days', 'Open', 'Description', ''],
        r.slice().sort((x, y) => x.days - y.days).map((p) => [p.name, p.days, badge(p.active ? 'open' : 'closed'), p.description || '-', actBtn('Edit', async () => planForm(p), 'btn ghost small')]), 'No plans yet. Create one.')); });
    }],
    ['Packages', async (panel) => {
      const box = el('div');
      panel.append(el('div', { class: 'card' }, el('div', { class: 'row-gap' }, el('button', { class: 'btn', type: 'button', onclick: () => packageForm() }, 'New package')), box));
      return watch('foodPackages', [], (r) => { box.replaceChildren(table(['Title', 'Plan', 'Contents', 'Visible', ''],
        r.map((p) => [p.title, plans.find((x) => x.id === p.planId)?.name || 'Any', p.contents, badge(p.active ? 'open' : 'closed'), actBtn('Edit', async () => packageForm(p), 'btn ghost small')]), 'No packages yet.')); });
    }],
    ['Payments', async (panel) => {
      const box = el('div'); panel.append(el('div', { class: 'card' }, box));
      return watch('foodPayments', [orderBy('createdAt', 'desc'), limit(200)], (r) => { box.replaceChildren(table(['Date', 'Member', 'Day no.', 'Amount', 'Method'],
        r.map((p) => [fmtDateTime(p.createdAt), nameOf(users, p.uid), p.dayNumber, naira(p.amount), p.method === 'cash' ? 'Cash' : 'Bank transfer']), 'No confirmed payments yet.')); });
    }]
  ]);
}
