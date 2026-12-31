import { el, toast, emptyState } from '../core/ui.js';
import { getState } from '../core/state.js';
import { naira, fmtDateTime, isoDay } from '../core/format.js';
import { watch, list, ref } from '../data/repo.js';
import { submitPaymentRequest } from '../data/ledger.js';
import { where, orderBy, setDoc, serverTimestamp } from '../firebase-sdk.js';
import { badge, pageHead, table, formModal, confirmBox, progress, tabs } from '../shared/kit.js';
import { FOOD } from '../config.js';

const packageView = (pkg) => !pkg ? el('p', { class: 'muted' }, 'Package details have not been published yet.')
  : el('div', {}, el('strong', {}, pkg.name), pkg.description ? el('p', { class: 'muted' }, pkg.description) : '',
    el('div', { class: 'pill-list' }, ...(pkg.items || []).map((i) => el('span', {}, i))));

export default async function render(c) {
  const s = getState(); const uid = s.user.uid; const un = [];
  const [plans, packages] = await Promise.all([list('foodPlans'), list('foodPackages')]);
  const pkgById = Object.fromEntries(packages.map((p) => [p.id, p]));
  let mine = [];
  const plansBox = el('div', { class: 'grid cols-3' }), mineBox = el('div', { class: 'grid' }), payBox = el('div');

  const drawPlans = () => {
    const active = plans.filter((p) => p.active).sort((a, b) => a.days - b.days);
    plansBox.replaceChildren(...(active.length ? active.map((p) => {
      const joined = mine.some((m) => m.planId === p.id && ['active', 'completed'].includes(m.status));
      return el('div', { class: 'card plan' }, el('h3', {}, p.name), el('div', { class: 'stat' }, `${p.days} days`),
        el('p', { class: 'muted' }, `${naira(FOOD.dailyAmount)} daily · total ${naira(p.days * FOOD.dailyAmount)}`),
        packageView(pkgById[p.packageId]),
        el('button', { class: 'btn', disabled: joined, onclick: async () => {
          if (!(await confirmBox(`Join the ${p.name}? You contribute ${naira(FOOD.dailyAmount)} every day until ${p.days} contributions are confirmed.`, 'Join plan'))) return;
          try { await setDoc(ref('foodMembers', `${uid}_${p.id}`), { uid, userName: s.profile?.fullName || 'Member', planId: p.id, planName: p.name, requiredDays: p.days, confirmedDays: 0, status: 'active', createdAt: serverTimestamp() }); toast('You joined the plan.', 'success'); }
          catch { toast('Could not join this plan.', 'error'); }
        } }, joined ? 'Already joined' : 'Join this plan'));
    }) : [el('div', { class: 'card' }, emptyState('No plans published', 'Food Supply plans will appear here once the admin publishes them.', '🍚'))]));
  };
  const drawMine = () => {
    mineBox.replaceChildren(...(mine.length ? mine.map((m) => {
      const plan = plans.find((p) => p.id === m.planId);
      return el('div', { class: 'card plan' }, el('div', { class: 'row-gap', style: 'justify-content:space-between' }, el('h3', {}, m.planName), badge(m.status)),
        progress(m.confirmedDays, m.requiredDays),
        el('p', { class: 'muted' }, `${m.confirmedDays}/${m.requiredDays} contributions confirmed · ${Math.max(0, m.requiredDays - m.confirmedDays)} remaining`),
        el('p', { class: 'faint', style: 'font-size:.85rem' }, 'Missed days do not count. Your plan continues until all contributions are confirmed.'),
        packageView(pkgById[plan?.packageId]),
        m.status === 'active' ? el('button', { class: 'btn', onclick: () => formModal({
          title: `Pay ${naira(FOOD.dailyAmount)} contribution`, intro: 'Submit your payment reference. An admin must confirm it before it counts.', submitLabel: 'Submit payment',
          fields: [{ name: 'reference', label: 'Payment reference', required: true }, { name: 'paymentDate', label: 'Payment date', type: 'date', value: isoDay(), required: true }],
          onSubmit: async (v) => { await submitPaymentRequest({ service: 'food', amount: FOOD.dailyAmount, reference: v.reference, paymentDate: v.paymentDate, memberDocId: m.id, userName: s.profile?.fullName }); toast('Payment submitted for verification.', 'success'); }
        }) }, `Submit ${naira(FOOD.dailyAmount)} payment`) : el('p', { class: 'notice' }, m.status === 'delivered' ? 'Your food package has been delivered.' : 'All contributions confirmed. Your package is ready for collection.'));
    }) : [el('div', { class: 'card' }, emptyState('No active plan', 'Choose a plan to start contributing.', '🍚'))]));
  };

  const content = el('div', { class: 'content' }, pageHead('Food Supply', `Contribute ${naira(FOOD.dailyAmount)} daily and receive your food package`));
  const panelWrap = el('div');
  content.append(panelWrap);
  c.append(content);
  const stopTabs = tabs(panelWrap, [
    ['My plans', (p) => { p.append(mineBox); }],
    ['Choose a plan', (p) => { p.append(plansBox); }],
    ['Payment history', (p) => { p.append(el('div', { class: 'card' }, payBox)); }]
  ]);
  un.push(watch('foodMembers', [where('uid', '==', uid)], (r) => { mine = r; drawMine(); drawPlans(); }));
  un.push(watch('paymentRequests', [where('uid', '==', uid), where('service', '==', 'food'), orderBy('createdAt', 'desc')], (r) => {
    payBox.replaceChildren(table(['Date', 'Plan', 'Reference', 'Method', 'Status'], r.map((p) => [fmtDateTime(p.createdAt), mine.find((m) => m.id === p.memberDocId)?.planName || '-', p.reference, p.method === 'cash' ? 'Cash' : 'Bank transfer', badge(p.status)]), 'No payments yet.'));
  }));
  drawPlans(); drawMine();
  return () => { stopTabs(); un.forEach((f) => f()); };
}
