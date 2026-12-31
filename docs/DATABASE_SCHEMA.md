# Firestore schema (all timestamps use serverTimestamp())

| Collection | Doc ID | Key fields | Who writes |
|---|---|---|---|
| users | uid | fullName, email, phone, role="member", status | Owner (create; edit name/phone only); admin (status) |
| adminProfiles | uid | email, displayName | Verified allow-listed admin |
| settings | contact / limits | contact placeholders; minDeposit, minWithdrawal (0 = none) | Admin |
| bankAccounts | uid | balance, simulated=true | Owner creates at 0; admin updates |
| bankTransactions | paymentId | uid, type, amount, simulated | Admin |
| transferRequests | auto | uid, recipientBank, accountNumber, recipientName, amount, status, simulated | Member (pending); admin reviews |
| airtimeOrders | auto | uid, kind, network, phone, amount, planLabel, status, simulated | Member (pending); admin updates |
| paymentRequests | dedupeKey | uid, service, method (bank_transfer/cash), amount, reference, status, reviewedBy, recordedBy | Member (pending bank transfers); admin (cash, review) |
| savingsAccounts | uid | balance | Owner creates at 0; admin updates |
| savingsTransactions | paymentId or wd_{id} | uid, type, amount | Admin |
| withdrawalRequests | auto | uid, amount, status, reviewedBy | Member (pending); admin reviews |
| foodPlans | planId | name, days (30/90/180), dailyAmount, packageId, active | Admin |
| foodPackages | packageId | name, items[], description | Admin |
| foodMembers | uid_planId | uid, planId, requiredDays, confirmedDays, status | Member joins; admin updates |
| foodPayments | paymentId | uid, memberDocId, dayNumber, amount | Admin |
| fundingGroups | auto | name, dailyAmount, startDate, endDate, status (open/active/closed) | Admin |
| fundingMembers | groupId_uid | groupId, uid, displayName, status, position | Member requests; admin approves, assigns position |
| fundingPayments | paymentId | uid, groupId, amount | Admin |
| fundingPayouts | auto | groupId, cycleNumber, recipientName, amount, dueDate, status | Admin |
| chatThreads | uid | status, lastText, lastSender | Member or admin |
| adminMessages | auto | threadId, senderUid, senderRole, text | Member or admin |
| announcements | auto | title, body, active | Admin |
| notifications | auto | uid, title, body, read | Admin creates; owner sets read=true |
| auditLogs | auto | action, actorUid, actorEmail, targetType, targetId, details | Admin create-only |

## Spark limits and trusted-backend gaps
- Balances are cached fields written only by admin batches. There are no server-side invariants.
- Rules cannot sum pending withdrawals; admins check the balance on completion.
- Real provider payments, webhooks, scheduled reminders and reconciliation need a trusted backend.
