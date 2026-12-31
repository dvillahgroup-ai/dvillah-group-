# Integrations needed before real-money operation

Do not enable any of these until the required regulatory authorisation and licensed partners are in place. Get legal advice on licensing for deposit-taking, savings, rotating contribution schemes and payment services.

1. Licensed payment/banking partner for transfers, collections and payouts (with sandbox first).
2. Virtual or dynamic account numbers, or another unique payment reference system, for automatic incoming-payment identification (the company account is currently shared).
3. Webhook receiver and signature verification on a trusted server (Cloud Functions on Blaze, or an external backend).
4. Server-side ledger: atomic balance updates, idempotency keys, and invariants that browser clients and admin sessions cannot bypass.
5. Automated reconciliation against bank statements, with a difference-resolution workflow.
6. Licensed airtime/data provider API with secure credential storage (server only).
7. Scheduled jobs: daily payment reminders, overdue flags, payout reminders, ten-day cycle tracking.
8. KYC/identity verification, AML screening, and transaction limits if required by the regulator.
9. Admin hardening: multi-factor authentication, custom claims set from a trusted server, per-action dual approval for large payouts.
10. Receipt photo uploads (Firebase Storage with size and type restrictions; check plan requirements).
11. Backups and monitoring: Firestore exports, error reporting, uptime alerts.
12. Legal documents: terms, privacy policy (NDPR/data protection), refund and complaint processes.
