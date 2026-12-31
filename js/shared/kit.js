import { el, withButton, friendlyError, showFieldErrors } from '../core/ui.js';
import { statusLabel } from '../core/format.js';

const OK = ['confirmed', 'completed', 'approved', 'simulated_delivered', 'paid', 'delivered'];
const ERR = ['rejected', 'failed'];
const WARN = ['pending', 'requested', 'processing', 'open', 'scheduled'];
export const badge = (s) => el('span', { class: 'badge ' + (OK.includes(s) ? 'ok' : ERR.includes(s) ? 'err' : WARN.includes(s) ? 'warn' : '') }, statusLabel(s));

export const pageHead = (title, sub, ...actions) =>
  el('div', { class: 'page-head' }, el('div', {}, el('h2', {}, title), sub ? el('p', { class: 'muted' }, sub) : ''), el('div', { class: 'row-gap' }, ...actions));

export function table(headers, rows, empty = 'No records yet.') {
  if (!rows.length) return el('p', { class: 'muted', style: 'padding:14px 0' }, empty);
  return el('div', { class: 'table-wrap' }, el('table', {},
    el('thead', {}, el('tr', {}, ...headers.map((h) => el('th', {}, h)))),
    el('tbody', {}, ...rows.map((r) => el('tr', {}, ...r.map((cell) => el('td', {}, cell ?? '')))))));
}

export const kv = (pairs) => el('div', { class: 'kv' }, ...pairs.filter(Boolean).map(([k, v]) => el('div', { class: 'kv-row' }, el('span', { class: 'muted' }, k), el('strong', {}, v ?? '-'))));

export function modal(title, body, actions = []) {
  const back = el('div', { class: 'modal-back', onclick: (e) => { if (e.target === back) close(); } });
  const close = () => { back.remove(); document.removeEventListener('keydown', esc); };
  const esc = (e) => { if (e.key === 'Escape') close(); };
  document.addEventListener('keydown', esc);
  back.append(el('div', { class: 'modal', role: 'dialog', 'aria-modal': 'true' },
    el('div', { class: 'modal-head' }, el('h3', {}, title), el('button', { class: 'btn ghost small no-print', onclick: close, 'aria-label': 'Close' }, '✕')),
    el('div', { class: 'modal-body' }, body),
    actions.length ? el('div', { class: 'modal-actions no-print' }, ...actions) : ''));
  document.body.append(back);
  return { close };
}

export function confirmBox(message, yes = 'Confirm', title = 'Please confirm') {
  return new Promise((resolve) => {
    const m = modal(title, el('p', {}, message), [
      el('button', { class: 'btn ghost', onclick: () => { m.close(); resolve(false); } }, 'Cancel'),
      el('button', { class: 'btn', onclick: () => { m.close(); resolve(true); } }, yes)]);
  });
}

function buildField(f) {
  const id = 'f_' + f.name;
  let input;
  if (f.type === 'select') {
    input = el('select', { id, name: f.name }, ...(f.options || []).map(([v, l]) => el('option', { value: v, selected: String(v) === String(f.value ?? '') }, l)));
  } else if (f.type === 'textarea') {
    input = el('textarea', { id, name: f.name, rows: f.rows || 4, placeholder: f.placeholder || '' }, f.value || '');
  } else if (f.type === 'checkbox') {
    return el('label', { class: 'check' }, el('input', { type: 'checkbox', name: f.name }), el('span', {}, f.label));
  } else {
    input = el('input', { id, name: f.name, type: f.type || 'text', value: f.value ?? '', placeholder: f.placeholder || '', ...(f.attrs || {}) });
  }
  return el('div', { class: 'field' }, el('label', { for: id }, f.label), input, f.hint ? el('small', { class: 'faint' }, f.hint) : '');
}

export function formModal({ title, intro, fields, submitLabel = 'Save', onSubmit }) {
  const err = el('div');
  const form = el('form', { novalidate: true }, intro ? el('p', { class: 'muted', style: 'margin-bottom:12px' }, intro) : '',
    ...fields.map(buildField), err, el('button', { class: 'btn block', type: 'submit' }, submitLabel));
  const m = modal(title, form);
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    err.className = ''; err.textContent = ''; showFieldErrors(form, {});
    const values = {}; const missing = {};
    for (const f of fields) {
      const node = form.elements[f.name];
      values[f.name] = f.type === 'checkbox' ? node.checked : node.value.trim();
      if (f.required && (f.type === 'checkbox' ? !node.checked : !values[f.name])) missing[f.name] = 'This field is required.';
    }
    if (Object.keys(missing).length) { showFieldErrors(form, missing); return; }
    try { await withButton(form.querySelector('button[type=submit]'), () => onSubmit(values)); m.close(); }
    catch (ex) { err.className = 'form-error'; err.textContent = friendlyError(ex); }
  });
  return m;
}

export function tabs(container, items) {
  let cleanup = null;
  const bar = el('div', { class: 'tabs' });
  const panel = el('div', { class: 'tab-panel grid' });
  const select = async (i) => {
    if (cleanup) { try { cleanup(); } catch {} cleanup = null; }
    [...bar.children].forEach((b, j) => b.classList.toggle('active', i === j));
    panel.replaceChildren();
    cleanup = (await items[i][1](panel)) || null;
  };
  items.forEach(([label], i) => bar.append(el('button', { class: 'tab', type: 'button', onclick: () => select(i) }, label)));
  container.append(bar, panel);
  select(0);
  return () => { if (cleanup) cleanup(); };
}

export const progress = (done, total) => {
  const pct = total ? Math.min(100, Math.round((done / total) * 100)) : 0;
  return el('div', { class: 'progress', title: `${pct}%` }, el('span', { style: `width:${pct}%` }));
};

export function download(filename, rows) {
  const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const blob = new Blob([rows.map((r) => r.map(esc).join(',')).join('\n')], { type: 'text/csv' });
  const a = el('a', { href: URL.createObjectURL(blob), download: filename });
  document.body.append(a); a.click(); a.remove();
}
