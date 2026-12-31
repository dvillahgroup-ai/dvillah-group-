# DVILLAH GROUP LIMITED - Web App (complete project)

Pre-authorisation release. Dvillah Bank (simulated wallet) and Dvillah Services (Savings, Food Supply, Funding) are separate areas with separate records. All real-money operations are simulated or manual.

Stack: HTML5, CSS3, JavaScript ES modules, Firebase Authentication and Firestore (Spark plan), PWA, GitHub Pages.

## Quick start
1. Copy `js/firebase-config.template.js` to `js/firebase-config.js` and add your Firebase web config.
2. Follow `docs/FIREBASE_SETUP.md` (Auth, Firestore, rules, indexes, authorised domains).
3. Upload to GitHub: `docs/GITHUB_UPLOAD.md`. Deploy on GitHub Pages: `docs/DEPLOYMENT.md`.
4. Test with `docs/TESTING.md`. Future work: `docs/FUTURE_INTEGRATIONS.md`.

## Structure
- `index.html`, `manifest.json`, `sw.js`, `offline.html`: app shell and PWA
- `css/`: design system (dark purple)
- `js/auth`, `js/bank`, `js/services`, `js/shared`, `js/admin`, `js/data`, `js/core`
- `firestore.rules`, `firestore.indexes.json`, `firebase.json`
- `docs/`: guides and schema

## Security model
Admin access = verified email in the two-address allowlist, enforced in `firestore.rules`. Members can only create pending requests; only admins can confirm payments or change balances; confirmed records are immutable; every admin action is audit-logged. Because Spark has no trusted backend, balances are cached fields written only by admin sessions (see `docs/DATABASE_SCHEMA.md`).

## Logo
`assets/img/logo.svg` and the icons are a vector recreation of the supplied logo. Replace `assets/img/logo.svg`, `assets/img/logo.png` and `assets/icons/*.png` with the official files when available.

Never commit service-account keys or private credentials.
 yup
