# Testing checklist

Use two normal test accounts (A and B) and one admin account. Use a separate Firebase test project if possible.

## Registration, login, recovery
- [ ] Register A: validation errors show for bad name, email, phone, short/no-number password.
- [ ] Verification email arrives; before verifying, the app shows the Verify screen and no dashboard.
- [ ] After verifying, "I've verified my email" opens the dashboard.
- [ ] Login with wrong password shows a clear error. Session persists after page reload. Logout works.
- [ ] Forgot password sends an email; reset link works; login with the new password works.

## Admin access
- [ ] Admin email (verified) lands on `#/admin`.
- [ ] Ordinary user opening `#/admin` is redirected to the customer app.
- [ ] In the browser console, an ordinary user's attempt to read `auditLogs`, `users` (others), or `paymentRequests` of another user is denied.
- [ ] Editing own profile cannot change `role`; the rules reject extra fields.
- [ ] Registering with a similar-looking email (not on the list) never gives admin access.

## Customer access and data protection
- [ ] A cannot read B's bank, savings, payments, withdrawals, notifications or chat.
- [ ] A cannot change own `balance`, confirm own payments, or approve own withdrawals (try via console `updateDoc`; expect permission denied).
- [ ] A cannot edit a confirmed payment.

## Bank (simulated)
- [ ] Transfer: form validation (10-digit account), review screen, submit; admin sees it under Transfers; process to completed; A sees the new status and a receipt. No balance changes.
- [ ] Receive: A submits a reference; admin confirms; wallet is credited; duplicate reference is blocked.
- [ ] Airtime: A submits an order; it appears instantly in admin Notifications and Airtime; admin approves; A is notified.
- [ ] Data: no plans message until admin adds plans; then selection and order work.

## Savings
- [ ] Deposit reference stays Pending until admin confirms; balance changes only after confirmation.
- [ ] Withdrawal above balance is rejected; partial withdrawal works; admin moves it to Processing then Mark paid; balance reduces; no fees.
- [ ] Admin cannot process their own request.

## Food Supply
- [ ] Admin creates a package and a plan; A sees the package before joining and can join.
- [ ] A submits one ₦1,000 payment per day; admin confirms; progress increases by one.
- [ ] Missed days show in the admin audit with outstanding amount; plan is not cancelled.
- [ ] Admin records a cash payment from the customer page; it shows the admin email; duplicate receipt reference is blocked.

## Funding
- [ ] Admin creates a group; A requests to join; not approved automatically.
- [ ] Admin approves A, adds others by name, assigns unique positions (duplicates rejected).
- [ ] Payout schedule generation requires ten members with positions and a start date.
- [ ] A sees member names but no one else's payments. Payout marked paid is shown to A.
- [ ] Position changes appear in System activity logs.

## Payments and audit
- [ ] Pending, confirmed, rejected filters work; rejected payments don't change any balance.
- [ ] Every admin action creates an audit log; logs cannot be edited.

## Notifications and chat
- [ ] Member receives notifications after confirmations; Mark read works.
- [ ] Chat: member message appears in the admin inbox; admin reply appears for the member; close/reopen works.

## PWA, mobile, offline
- [ ] App installs on Android/desktop; icon and splash show the logo.
- [ ] Turn on airplane mode: offline banner shows; reload shows the app or offline page.
- [ ] Layout is usable at 360px, 768px and 1280px widths; bottom navigation on mobile, sidebar on desktop.
