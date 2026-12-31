# Firebase setup (Spark plan)

1. Go to https://console.firebase.google.com and create a project (Spark plan is the default).
2. **Add a web app**: Project settings > General > Your apps > Web (</>). Register it and copy the config object.
3. In the repo, copy `js/firebase-config.template.js` to `js/firebase-config.js` and paste your values. These are public identifiers, not secrets.
4. **Authentication**: Build > Authentication > Get started > Sign-in method > enable **Email/Password**.
5. **Authorised domains**: Authentication > Settings > Authorized domains > Add domain. Add your GitHub Pages host, for example `yourname.github.io` (host only: no https:// and no repository path). `localhost` is there by default for local testing.
6. **Firestore**: Build > Firestore Database > Create database > choose a region close to Nigeria/your users > start in **production mode**.
7. **Rules**: Firestore > Rules tab. Paste the full contents of `firestore.rules` and Publish. (Or use the CLI below.)
8. **Indexes**: Firestore > Indexes > Composite. The easiest way is the CLI (below). If a query fails, the browser console shows a link that creates the missing index in one click.
9. **Optional CLI deploy** (needs Node.js):
   ```
   npm install -g firebase-tools
   firebase login
   firebase use --add        # pick your project
   firebase deploy --only firestore:rules,firestore:indexes
   ```
10. Email templates: Authentication > Templates. Customise the verification and password-reset emails (sender name, subject).
11. **First admin**: register in the app with `pixelgroup677@gmail.com` or `dvillahgroup@gmail.com`, verify the email, then log in. You will land on the admin dashboard. No other email can become an admin.
12. **First-time admin configuration** (in the app):
    - Admin > Food Supply > Food packages: create the real packages. Then Plans.
    - Admin > Funding: create groups.
    - Admin > Airtime & Data: add data plans and prices.
    - Settings documents `settings/contact` (company bank details, support phone and email) and `settings/limits` (`minDeposit`, `minWithdrawal`, 0 = none) can be created in the Firestore console by an admin (fields as strings/numbers). Until then the app shows clearly marked placeholders.

## What needs Blaze or a trusted backend
- Firebase Storage for receipt photo uploads (not used in this release; check current Storage plan requirements in your console).
- Cloud Functions (scheduled reminders, automatic reconciliation, server-side balance invariants).
- Real payment provider webhooks and bank/airtime/data APIs.
Never put service-account JSON or API secrets in this repository.
