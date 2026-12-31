import { el } from '../core/ui.js';
import { modal, kv, badge } from '../shared/kit.js';
import { fmtDateTime, naira } from '../core/format.js';
import { APP } from '../config.js';

export function showReceipt({ title, id, status, date, amount, rows = [], simulated = true }) {
  const body = el('div', {},
    el('div', { class: 'center', style: 'margin-bottom:12px' }, el('img', { src: 'assets/img/logo.svg', alt: '', style: 'width:56px;margin:0 auto 6px;background:#fff;border-radius:16px;padding:6px' }),
      el('strong', {}, APP.name), el('div', { class: 'stat' }, naira(amount)), badge(status)),
    kv([['Reference', id], ['Date', fmtDateTime(date)], ...rows]),
    simulated ? el('p', { class: 'notice', style: 'margin-top:12px' }, 'Simulated record. No real money was moved.') : '');
  modal(title, body, [el('button', { class: 'btn small', onclick: () => { document.body.classList.add('printing'); window.print(); setTimeout(() => document.body.classList.remove('printing'), 500); } }, 'Print / Save PDF')]);
}
