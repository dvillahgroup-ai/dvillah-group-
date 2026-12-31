import { getState } from './core/state.js';
import { guard } from './core/guard.js';
import { el, emptyState, showLoader, hideLoader } from './core/ui.js';
import { renderShell } from './shared/shell.js';

// pattern -> lazy module. Each module exports default render(container, ctx) and may return a cleanup fn.
const ROUTES = [
  { path: '/login', mod: './auth/authViews.js', fn: 'loginView', shell: 'none', public: true },
  { path: '/register', mod: './auth/authViews.js', fn: 'registerView', shell: 'none', public: true },
  { path: '/forgot', mod: './auth/authViews.js', fn: 'forgotView', shell: 'none', public: true },
  { path: '/reset', mod: './auth/authViews.js', fn: 'resetView', shell: 'none', public: true },
  { path: '/verify', mod: './auth/authViews.js', fn: 'verifyView', shell: 'none', needAuth: true },
  { path: '/profile', mod: './auth/authViews.js', fn: 'profileView', shell: 'customer', guard: 'user' },
  { path: '/app', mod: './bank/bankDashboard.js', shell: 'customer', guard: 'user' },
  { path: '/app/send', mod: './bank/transfers.js', shell: 'customer', guard: 'user' },
  { path: '/app/receive', mod: './bank/receive.js', shell: 'customer', guard: 'user' },
  { path: '/app/airtime', mod: './bank/airtimeData.js', shell: 'customer', guard: 'user' },
  { path: '/app/history', mod: './shared/transactions.js', shell: 'customer', guard: 'user' },
  { path: '/services', mod: './services/servicesDashboard.js', shell: 'customer', guard: 'user' },
  { path: '/services/savings', mod: './services/savings.js', shell: 'customer', guard: 'user' },
  { path: '/services/food', mod: './services/food.js', shell: 'customer', guard: 'user' },
  { path: '/services/funding', mod: './services/funding.js', shell: 'customer', guard: 'user' },
  { path: '/chat', mod: './shared/chat.js', shell: 'customer', guard: 'user' },
  { path: '/notifications', mod: './shared/notifications.js', shell: 'customer', guard: 'user' },
  { path: '/admin', prefix: true, mod: './admin/adminApp.js', shell: 'admin', guard: 'admin' }
];

let cleanup = null;
let token = 0;

export const go = (path) => { location.hash = '#' + path; };
export const currentPath = () => (location.hash.replace(/^#/, '').split('?')[0] || '/');

function match(path) {
  return ROUTES.find((r) => r.path === path || (r.prefix && (path === r.path || path.startsWith(r.path + '/'))));
}

export async function render() {
  const s = getState();
  if (!s.ready) return;
  const root = document.getElementById('app');
  const path = currentPath();
  const my = ++token;
  if (cleanup) { try { cleanup(); } catch {} cleanup = null; }

  if (path === '/' || path === '') return go(!s.user ? '/login' : !s.user.emailVerified ? '/verify' : s.isAdmin ? '/admin' : '/app');
  const route = match(path);
  if (!route) { root.replaceChildren(el('div', { class: 'auth-wrap' }, el('div', { class: 'auth-card' }, emptyState('Page not found', 'That page does not exist.'), el('a', { class: 'btn block', href: '#/' }, 'Go home')))); return; }

  if (route.public && s.user && s.user.emailVerified && path !== '/reset') return go(s.isAdmin ? '/admin' : '/app');
  if (route.needAuth && !s.user) return go('/login');
  if (route.guard) { const redirect = guard(route.guard); if (redirect) return go(redirect); }

  showLoader('Loading...');
  try {
    const mod = await import(route.mod);
    if (my !== token) return;
    const view = route.fn ? mod[route.fn] : mod.default;
    const container = el('div', { class: 'view' });
    if (route.shell === 'none') root.replaceChildren(container);
    else root.replaceChildren(renderShell(route.shell, container, path));
    const params = { path, section: path.split('/')[2] || '', sub: path.split('/')[3] || '' };
    cleanup = (await view(container, params)) || null;
  } catch (err) {
    console.error(err);
    const missing = /Failed to fetch dynamically|Importing a module script failed|error loading dynamically|Unexpected token '<'/i.test(String(err?.message));
    const box = el('div', { class: 'content' }, el('div', { class: 'card' },
      emptyState(missing ? 'Module not installed yet' : 'Something went wrong',
        missing ? 'This section ships in a later batch of the project files.' : 'Please reload and try again.')));
    root.replaceChildren(route.shell === 'none' ? el('div', { class: 'auth-wrap' }, box) : renderShell(route.shell, box, path));
  } finally { hideLoader(); }
}

export function startRouter() {
  window.addEventListener('hashchange', render);
  render();
}
