import { el, toast } from '../core/ui.js';
import { fmtDateTime, toDate } from '../core/format.js';
import { list } from '../data/repo.js';
import { where } from '../firebase-sdk.js';
import { adminWrite, stamp } from './actions.js';
import { auth } from '../firebase-init.js';
import { formModal, modal, table } from '../shared/kit.js';

export function openFollowUp({ service, uid, userName, memberDocId, groupId }) {
  formModal({
    title: `Follow-up · ${userName}`, submitLabel: 'Record follow-up',
    fields: [{ name: 'type', label: 'Type', type: 'select', options: [['call', 'Phone call'], ['sms', 'SMS / message'], ['visit', 'Visit'], ['other', 'Other']] }, { name: 'note', label: 'What was discussed / outcome', type: 'textarea', required: true }],
    onSubmit: async (v) => {
      const u = auth.currentUser;
      const d = { service, uid, userName, memberDocId, type: v.type, note: v.note, actorUid: u.uid, actorEmail: u.email.toLowerCase(), createdAt: stamp() };
      if (groupId) d.groupId = groupId;
      await adminWrite('followUps', null, d, 'followup.recorded', { service, uid, type: v.type }, { create: true });
      toast('Follow-up recorded.', 'success');
    }
  });
}

export async function showHistory(title, memberDocId, paymentRows) {
  const fu = (await list('followUps', where('memberDocId', '==', memberDocId))).sort((a, b) => (toDate(b.createdAt)?.getTime() || 0) - (toDate(a.createdAt)?.getTime() || 0));
  modal(title, el('div', {}, el('h3', {}, 'Confirmed payments'), table(['Date', 'Amount', 'Method'], paymentRows.map((p) => [fmtDateTime(p.createdAt), p.amount, p.method || '-']), 'No confirmed payments.'),
    el('h3', { style: 'margin-top:14px' }, 'Follow-up log'), table(['Date', 'Type', 'By', 'Note'], fu.map((f) => [fmtDateTime(f.createdAt), f.type, f.actorEmail, f.note]), 'No follow-ups recorded.')));
}
