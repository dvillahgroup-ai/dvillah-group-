export const APP = {
  name: 'DVILLAH GROUP LIMITED',
  short: 'Dvillah',
  currency: 'NGN',
  simulationNotice: 'Pre-authorisation release: banking, airtime and data actions are simulated. No real money moves.'
};

// UI hint only. Real enforcement is in firestore.rules.
export const ADMIN_EMAILS = ['pixelgroup677@gmail.com', 'dvillahgroup@gmail.com'];

export const FOOD = {
  dailyAmount: 1000,
  planDays: { oneMonth: 30, threeMonth: 90, sixMonth: 180 }
};

export const FUNDING = {
  groupSize: 10,
  cycleDays: 10,
  // payout = dailyAmount x groupSize x cycleDays (= 100 x dailyAmount)
  payoutFor: (dailyAmount) => dailyAmount * 10 * 10
};

export const SAVINGS = { processingDays: 1 };

export const NETWORKS = ['MTN', 'Airtel', 'Glo', '9mobile'];

// Admin-configurable in settings/contact. Never hard-code real details here.
export const CONTACT_PLACEHOLDERS = {
  bankName: '[Company bank name - to be provided]',
  accountName: '[Account name - to be provided]',
  accountNumber: '[Account number - to be provided]',
  supportPhone: '[Support phone - to be provided]',
  supportEmail: '[Support email - to be provided]'
};

export const ROUTE_BASE = location.pathname.endsWith('/')
  ? location.pathname
  : location.pathname.replace(/[^/]*$/, '');
