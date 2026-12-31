# Deployment: GitHub Pages (chosen method)

GitHub Pages serves static files only. This app is fully static (HTML, CSS, JavaScript modules) and talks to Firebase directly from the browser, so Pages works. It does **not** provide Firebase Hosting features, and Firebase rules are deployed separately (see FIREBASE_SETUP.md).

1. Repository > **Settings > Pages**.
2. Source: **Deploy from a branch**. Branch: `main`, folder: `/ (root)`. Save.
3. Wait a minute. Your site appears at `https://YOURNAME.github.io/REPO-NAME/`.
4. Add `YOURNAME.github.io` to Firebase **Authorized domains** (Authentication > Settings). Without this, login and password-reset emails will fail.
5. Open the URL, register, verify email, log in.
6. **Install as an app**: on Android Chrome use menu > Install app / Add to Home screen. On desktop Chrome use the install icon in the address bar. iPhone: Share > Add to Home Screen.

## Notes
- All paths in the app are relative, so it works under the `/REPO-NAME/` sub-path.
- After updating files, bump `VERSION` in `sw.js` (for example `dvillah-v3`) so phones pick up the new version.
- Custom domain: add it under Pages settings, then add it to Firebase Authorized domains too.
- Password-reset and verification emails use Firebase's hosted action page by default, which works without extra setup.
