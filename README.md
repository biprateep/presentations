# Presentations

Interactive web presentations by **Biprateep Dey**, hosted on GitHub Pages at:
- **Index:** https://biprateep.de/presentations/ (also reachable via https://biprateep.github.io/presentations/)
- **Per-talk URL:** `https://biprateep.de/presentations/<BranchName>/`

## Orphan-Branch Architecture

To keep the repository lightweight and avoid git history bloat across talks:

- **`main`** holds only this README, the deployment workflow (`.github/workflows/deploy.yml`), and the `publish_talk.sh` helper — no presentation assets live on `main`.
- **Each presentation lives on its own orphan branch** (for example, `ML4PS2026`), completely independent of `main` and every other talk.
- The GitHub Actions workflow exports every non-`main` branch into `_site/<branch>/`, builds a clean landing page at `_site/index.html`, and publishes `_site/` to GitHub Pages.

## Publishing or Updating a Talk

Run the helper script from any folder containing a self-contained web deck (`index.html`, relative assets):

```bash
./publish_talk.sh ML4PS2026 /path/to/deck-folder
```

This creates a single fresh orphan commit on branch `ML4PS2026` (zero history growth), force-pushes it to `origin`, and triggers the GitHub Pages deployment workflow.

Or manually:

```bash
git checkout --orphan MyTalk2027
git rm -rf .
cp -r /path/to/deck/* .
touch .nojekyll
git add -A
git commit -m "Publish MyTalk2027"
git push --force origin MyTalk2027
gh workflow run deploy.yml --repo biprateep/presentations
```
