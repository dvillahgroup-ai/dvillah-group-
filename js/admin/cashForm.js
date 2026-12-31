import { toast } from '../core/ui.js';
import { isoDay, naira } from '../core/format.js';
import { list } from '../data/repo.js';
import { where } from '../firebase-sdk.js';
import { recordCashPayment } from '../data/ledger.js';
import { formModal } from '../shared/kit.js';
import { FOOD } from '../config.js';

export async function openCashForm(user, preset = 'savings') {
  const [fm, gm, groups] = await Promise.all([list('foodMembers', where('uid', '==', user.id)), list('fundingMembers', where('uid', '==', user.id)), list('fundingGroups')]);
  const targets = [['none', 'Not applicable (Savings / Bank)'],
    ...fm.filter((m) => m.status === 'active').map((m) => [`food:${m.id}`, `Food Supply: ${m.planName}`]),
    ...gm.filter((m) => m.status === 'approved').map((m) => [`funding:${m.groupId}`, `Funding: ${groups.find((g) => g.id === m.groupId)?.name || m.groupId}`])];
  formModal({
    title: `Record cash payment · ${user.fullName}`, intro: 'Cash records are confirmed immediately and attributed to your admin account.', submitLabel: 'Confirm cash received and record',
    fields: [
      { name: 'service', label: 'Service', type: 'select', value: preset, options: [['savings', 'Savings'], ['food', 'Food Supply'], ['funding', 'Funding'], ['bank', 'Dvillah Bank wallet (simulated credit)']] },
      { name: 'target', label: 'Plan / group (for Food Supply or Funding)', type: 'select', options: targets },
      { name: 'amount', label: 'Amount (₦)', type: 'number', required: true, attrs: { min: '1' }, hint: `Food Supply: exactly ${naira(FOOD.dailyAmount)}. Funding: the group's daily amount.` },
      { name: 'paymentDate', label: 'Payment date', type: 'date', value: isoDay(), required: true },
      { name: 'reference', label: 'Receipt number / reference', required: true },
      { name: 'confirm', label: 'I confirm that this cash was physically received.', type: 'checkbox', required: true }],
    onSubmit: async (v) => {
      const p = { uid: user.id, userName: user.fullName, service: v.service, amount: v.amount, paymentDate: v.paymentDate, reference: v.reference };
      if (v.service === 'food') { if (!v.target.startsWith('food:')) throw new Error('Select the member\'s Food Supply plan.'); p.memberDocId = v.target.slice(5); }
      if (v.service === 'funding') { if (!v.target.startsWith('funding:')) throw new Error('Select the member\'s Funding group.'); p.groupId = v.target.slice(8); p.memberDocId = `${p.groupId}_${user.id}`; }
      await recordCashPayment(p);
      toast('Cash payment recorded.', 'success');
    }
  });
}
