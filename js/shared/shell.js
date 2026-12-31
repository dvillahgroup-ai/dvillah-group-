import { el } from '../core/ui.js';
import { getState } from '../core/state.js';
import { logout } from '../auth/auth.js';
import { APP } from '../config.js';

const CUSTOMER_NAV = [
  ['/app', '🏦', 'Bank'], ['/services', '💜', 'Services'], ['/notifications', '🔔', 'Alerts'], ['/chat', '💬', 'Support'], ['/profile', '👤', 'Profile']
];
const ADMIN_NAV = [
  ['/admin', '📊', 'Overview'], ['/admin/customers', '👥', 'Customers'], ['/admin/banking', '🏦', 'Banking'],
  ['/admin/savings', '💰', 'Savings'], ['/admin/food', '🍚', 'Food Supply'], ['/admin/funding', '🔁', 'Funding'],
  ['/admin/payments', '🧾', 'Payments'], ['/admin/withdrawals', '📤', 'Withdrawals'], ['/admin/transfers', '↗️', 'Transfers'],
  ['/admin/airtime', '📱', 'Airtime & Data'], ['/admin/chat', '💬', 'Chat'], ['/admin/announcements', '📣', 'Announcements'],
  ['/admin/notifications', '🔔', 'Notifications'], ['/admin/reports', '📈', 'Reports'], ['/admin/logs', '🛡️', 'Activity Logs']
];

const active = (href, path) => (href === '/admin' || href === '/app' ? path === href : path.startsWith(href));

export function renderShell(kind, view, path) {
  const s = getState();
  const items = kind === 'admin' ? ADMIN_NAV : CUSTOMER_NAV;
  const link = (it, cls) => el('a', { href: '#' + it[0], class: `${cls} ${active(it[0], path) || (it[0] === '/app' && path.startsWith('/app')) ? 'active' : ''}` },
    el('span', { class: 'ic' }, it[1]), kind === 'admin' || cls === 'bottom' ? el('span', {}, it[2]) : el('span', {}, it[2]));

  const sidebar = el('aside', { class: 'sidebar' },
    el('div', { class: 'side-brand' }, el('img', { class: 'logo-badge', src: 'assets/img/logo.svg', alt: '' }), el('span', {}, APP.short.toUpperCase() + (kind === 'admin' ? ' ADMIN' : ''))),
    ...items.map((i) => link(i, 'nav-link')),
    el('div', { style: 'flex:1' }),
    s.isAdmin && kind === 'customer' ? el('a', { class: 'nav-link', href: '#/admin' }, el('span', {}, '🛡️'), 'Admin') : '',
    s.isAdmin && kind === 'admin' ? el('a', { class: 'nav-link', href: '#/app' }, el('span', {}, '🏦'), 'Customer view') : '',
    el('button', { class: 'nav-link', style: 'background:none;border:0;cursor:pointer;text-align:left', onclick: () => logout() }, el('span', {}, '⎋'), 'Log out')
  );

  const topbar = el('div', { class: 'topbar' },
    el('div', { class: 'who' }, el('img', { class: 'logo-badge', src: 'assets/img/logo.svg', alt: 'Dvillah' }),
      el('div', {}, el('strong', {}, s.profile?.fullName || s.user?.displayName || 'Member'), el('div', { class: 'faint', style: 'font-size:.8rem' }, kind === 'admin' ? 'Administrator' : 'DVILLAH GROUP LIMITED'))),
    el('button', { class: 'btn ghost small', onclick: () => logout() }, 'Log out'));

  const main = el('main', { class: 'main' }, topbar);
  if (kind === 'customer' && (path === '/app' || path.startsWith('/app/') || path.startsWith('/services'))) {
    main.append(el('div', { class: 'area-switch' },
      el('a', { href: '#/app', class: path.startsWith('/app') ? 'active' : '' }, 'Dvillah Bank'),
      el('a', { href: '#/services', class: path.startsWith('/services') ? 'active' : '' }, 'Dvillah Services')));
  }
  main.append(view);

  const bottom = el('nav', { class: 'bottom-nav' },
    ...(kind === 'admin'
      ? [ADMIN_NAV[0], ADMIN_NAV[1], ADMIN_NAV[6], ADMIN_NAV[9], ADMIN_NAV[11]].map((i) => link(i, 'bottom'))
      : items.map((i) => link(i, 'bottom'))));

  return el('div', { class: 'shell' }, sidebar, main, bottom);
}
