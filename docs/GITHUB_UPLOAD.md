# Uploading to GitHub

## Option A: browser upload (no Git needed)
1. Create a GitHub account and a new repository (for example `dvillah-app`). Public is required for free GitHub Pages on most plans.
2. Unzip the project. Open the `dvillah-app` folder so you can see `index.html`.
3. In the repository click **Add file > Upload files**, then drag in **everything inside** the folder (not the folder itself) so `index.html` sits at the repository root. Keep folders (`css`, `js`, `assets`, `docs`) intact.
4. Make sure `js/firebase-config.js` (your filled-in copy of the template) is included.
5. Commit to the `main` branch.
If a drag-and-drop upload hits a file-count limit, upload folders in two or three batches.

## Option B: Git command line
```
cd dvillah-app
git init
git add .
git commit -m "Initial Dvillah web app"
git branch -M main
git remote add origin https://github.com/YOURNAME/dvillah-app.git
git push -u origin main
```

## Check before pushing
- No service-account JSON, `.env` file, or private key is in the folder (`.gitignore` blocks common names).
- `js/firebase-config.js` contains only the web config.
