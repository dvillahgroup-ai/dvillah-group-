import { el } from '../core/ui.js';
import { fmtDateTime } from '../core/format.js';
import { watch } from '../data/repo.js';
import { orderBy, limit } from '../firebase-sdk.js';
import { pageHead, table } from '../shared/kit.js';

export default function render(c) {
  const box = el('div'); const q = el('input', { placeholder: 'Filter by admin, action or target' }); let rows = [];
  const paint = () => { const t = q.value.toLowerCase(); box.replaceChildren(table(['Time', 'Admin', 'Action', 'Target', 'Details'], rows.filter((r) => `${r.actorEmail} ${r.action} ${r.targetType} ${r.targetId}`.toLowerCase().includes(t))
    .map((r) => [fmtDateTime(r.createdAt), r.actorEmail, r.action, `${r.targetType}/${(r.targetId || '').slice(0, 14)}`, JSON.stringify(r.details || {}).slice(0, 120)]), 'No activity recorded.')); };
  q.addEventListener('input', paint);
  c.append(el('div', { class: 'content' }, pageHead('System activity logs', 'Every admin action is recorded and cannot be edited or deleted'), el('div', { class: 'card' }, el('div', { class: 'field' }, q), box)));
  return watch('auditLogs', [orderBy('createdAt', 'desc'), limit(300)], (r) => { rows = r; paint(); });
}
