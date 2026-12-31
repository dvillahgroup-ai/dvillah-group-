import { setState, subscribe, getState } from './core/state.js';
import { el } from './core/ui.js';

const splash = document.getElementById('splash');
const hideSplash = () => { splash.classList.add('done'); setTimeout(() => splash.remove(), 600); };

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
}

subscribe((s) => { document.getElementById('offline-banner').hidden = s.online; });

function setupScreen(msg) {
  document.getElementById('app').replaceChildren(el('div', { class: 'auth-wrap' }, el('div', { class: 'auth-card' },
    el('div', { class: 'auth-brand' }, el('img', { class: 'logo-big', src: 'assets/img/logo.svg', alt: 'Dvillah' }), el('h1', {}, 'SETUP REQUIRED')),
    el('p', { class: 'muted' }, msg),
    el('p', { class: 'faint', style: 'margin-top:10px;font-size:.85rem' }, 'Copy js/firebase-config.template.js to js/firebase-config.js, fill in your Firebase web config, and reload.'))));
  hideSplash();
}

async function boot() {
  let init;
  try { init = await import('./firebase-init.js'); }
  catch { return setupScreen('The Firebase configuration file (js/firebase-config.js) was not found.'); }
  if (!init.configured) return setupScreen('The Firebase configuration still contains placeholder values.');

  const { initAuth } = await import('./auth/auth.js');
  const { startRouter, render } = await import('./router.js');
  let started = false;
  let lastKey = null;
  subscribe((s) => {
    if (!s.ready) return;
    if (!started) { started = true; hideSplash(); startRouter(); lastKey = key(s); return; }
    const k = key(s);
    if (k !== lastKey) { lastKey = k; render(); }
  });
  initAuth();
  setTimeout(() => { if (!getState().ready) setState({ ready: true }); }, 8000);
}
const key = (s) => `${s.user?.uid || ''}|${s.user?.emailVerified}|${s.isAdmin}`;
boot();
