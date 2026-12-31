const nf = new Intl.NumberFormat('en-NG', { style: 'currency', currency: 'NGN', maximumFractionDigits: 2 });

export const naira = (n) => nf.format(Number(n) || 0);

export function toDate(ts) {
  if (!ts) return null;
  if (typeof ts.toDate === 'function') return ts.toDate();
  const d = new Date(ts);
  return isNaN(d) ? null : d;
}
export function fmtDate(ts) {
  const d = toDate(ts);
  return d ? d.toLocaleDateString('en-NG', { day: '2-digit', month: 'short', year: 'numeric' }) : '-';
}
export function fmtDateTime(ts) {
  const d = toDate(ts);
  return d ? d.toLocaleString('en-NG', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : 'Pending...';
}
export const isoDay = (d = new Date()) => d.toISOString().slice(0, 10);
export function addDays(date, n) { const d = new Date(date); d.setDate(d.getDate() + n); return d; }

// Reference normalisation for duplicate prevention
export const normaliseRef = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 80);

export const statusLabel = (s) => ({
  pending: 'Pending verification', confirmed: 'Confirmed', rejected: 'Rejected',
  processing: 'Processing', completed: 'Completed', requested: 'Awaiting approval',
  approved: 'Approved', simulated_delivered: 'Delivered (simulated)', failed: 'Failed',
  active: 'Active', open: 'Open', closed: 'Closed'
}[s] || s);
