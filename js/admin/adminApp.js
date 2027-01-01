import { el, emptyState } from '../core/ui.js';

const PAGES = {
  '': './overview.js',
  customers: './customers.js',
  banking: './banking.js',
  savings: './savings.js',
  food: './food.js',
  funding: './funding.js',
  payments: './payments.js',
  withdrawals: './withdrawals.js',
  transfers: './transfers.js',
  airtime: './airtime.js',
  chat: './chat.js',
  announcements: './announcements.js',
  notifications: './notifications.js',
  reports: './reports.js',
  logs: './logs.js'
};

function note(container, title, text) {
  container.append(el('div', { class: 'content' }, el('div', { class: 'card' }, emptyState(title, text))));
}

export default async function render(container, params) {
  const file = PAGES[params.section];
  if (!file) { note(container, 'Page not found', 'That admin page does not exist.'); return; }

  let mod;
  try {
    mod = await import(file);
  } catch (err) {
    console.error(err);
    const missing = /Failed to fetch|Importing a module|error loading|Unexpected token '<'/i.test(String(err && err.message));
    note(container, missing ? 'This admin page is not installed yet' : 'Could not open this page',
      missing ? 'Its file has not been added to js/admin yet.' : 'Please reload and try again.');
    return;
  }

  const fn = typeof mod.default === 'function' ? mod.default : Object.values(mod).find((v) => typeof v === 'function');
  if (!fn) { note(container, 'Could not open this page', 'This page file has no render function.'); return; }
  return await fn(container, params);
}
