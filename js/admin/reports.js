import { el, toast, friendlyError } from '../core/ui.js';
import { naira, fmtDateTime, isoDay } from '../core/format.js';
import { list } from '../data/repo.js';
import { pageHead, table, download } from '../shared/kit.js';

export default async function render(c) {
  const pay = await list('paymentRequests');
  const conf = pay.filter((p) => p.status === 'confirmed');
  const sum = (a) => a.reduce((t, x) => t + (x.amount || 0), 0);
  const svc = ['savings', 'food', 'funding', 'bank'];
  const exp = (label, name, build) => el('button', { class: 'btn ghost', onclick: async () => { try { const rows = await build(); download(`${name}-${isoDay()}.csv`, rows); toast('Report downloaded.', 'success'); } catch (e) { toast(friendlyError(e), 'error'); } } }, label);
  c.append(el('div', { class: 'content' }, pageHead('Reports', 'Confirmed totals and CSV exports'),
    el('div', { class: 'card' }, el('h3', {}, 'Confirmed payments by service'), table(['Service', 'Bank transfer', 'Cash', 'Total', 'Pending'], svc.map((s) => [s, naira(sum(conf.filter((p) => p.service === s && p.method === 'bank_transfer'))), naira(sum(conf.filter((p) => p.service === s && p.method === 'cash'))), naira(sum(conf.filter((p) => p.service === s))), pay.filter((p) => p.service === s && p.status === 'pending').length]))),
    el('div', { class: 'card' }, el('h3', {}, 'Export (CSV)'), el('div', { class: 'row-gap' },
      exp('All payments', 'payments', async () => [['Date', 'Member', 'Service', 'Method', 'Amount', 'Reference', 'Status', 'Handled by'], ...pay.map((p) => [fmtDateTime(p.createdAt), p.userName, p.service, p.method, p.amount, p.reference, p.status, p.reviewedByEmail || p.recordedByEmail || ''])]),
      exp('Withdrawals', 'withdrawals', async () => [['Date', 'Member', 'Amount', 'Status', 'Handled by'], ...(await list('withdrawalRequests')).map((w) => [fmtDateTime(w.createdAt), w.userName, w.amount, w.status, w.reviewedByEmail || ''])]),
      exp('Food Supply members', 'food-members', async () => [['Member', 'Plan', 'Confirmed', 'Required', 'Status'], ...(await list('foodMembers')).map((m) => [m.userName, m.planName, m.confirmedDays, m.requiredDays, m.status])]),
      exp('Funding payments', 'funding-payments', async () => [['Date', 'Group', 'Member', 'Amount'], ...(await list('fundingPayments')).map((p) => [fmtDateTime(p.createdAt), p.groupId, p.uid, p.amount])]),
      exp('Audit log', 'audit-log', async () => [['Date', 'Admin', 'Action', 'Target', 'Details'], ...(await list('auditLogs')).map((l) => [fmtDateTime(l.createdAt), l.actorEmail, l.action, `${l.targetType}/${l.targetId}`, JSON.stringify(l.details || {})])]))),
    el('p', { class: 'notice' }, 'Reports are management summaries of recorded payments. They are not financial statements, and customer funds are not company profit.')));
}
