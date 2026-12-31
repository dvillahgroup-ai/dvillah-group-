import { el } from '../core/ui.js';
import { getState } from '../core/state.js';
import { naira } from '../core/format.js';
import { watch, watchOne } from '../data/repo.js';
import { where } from '../firebase-sdk.js';
import { pageHead } from '../shared/kit.js';

export default function render(c) {
  const uid = getState().user.uid; const un = [];
  const sv = el('div', { class: 'stat' }, '...'), fd = el('div', { class: 'stat' }, '...'), fu = el('div', { class: 'stat' }, '...');
  const tile = (href, icon, title, stat, sub) => el('a', { class: 'card tile', href }, el('div', { style: 'font-size:1.6rem' }, icon), el('h3', {}, title), stat, el('small', { class: 'muted' }, sub));
  c.append(el('div', { class: 'content' }, pageHead('Dvillah Services', 'Savings, Food Supply and Funding'),
    el('p', { class: 'notice' }, 'Services records are separate from your Dvillah Bank wallet. Nothing moves between them without your explicit authorisation.'),
    el('div', { class: 'grid cols-3' },
      tile('#/services/savings', '💰', 'Savings', sv, 'Total savings'),
      tile('#/services/food', '🍚', 'Food Supply', fd, 'Active plans'),
      tile('#/services/funding', '🔁', 'Funding', fu, 'Approved groups'))));
  un.push(watchOne('savingsAccounts', uid, (a) => { sv.textContent = naira(a?.balance || 0); }));
  un.push(watch('foodMembers', [where('uid', '==', uid)], (r) => { fd.textContent = `${r.filter((m) => m.status === 'active').length} active · ${r.reduce((a, m) => a + (m.confirmedDays || 0), 0)} days paid`; }));
  un.push(watch('fundingMembers', [where('uid', '==', uid)], (r) => { fu.textContent = `${r.filter((m) => m.status === 'approved').length} approved · ${r.filter((m) => m.status === 'requested').length} pending`; }));
  return () => un.forEach((f) => f());
}
