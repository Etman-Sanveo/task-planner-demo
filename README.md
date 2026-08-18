# Sanveo Task Planner — Public Demo

A static, backend-free build of the Project Task Planner, for showing the tool
to people without giving them a server or any real project data.

**Live site:** `https://<your-github-username>.github.io/<repo-name>/`

## What's different from the real app

The production app is a React frontend talking to a FastAPI + SQLite backend.
This build keeps the frontend byte-for-byte the same in look and behaviour but
swaps `src/api/client.js` for an in-browser mock:

| Real app | This demo |
| --- | --- |
| FastAPI + SQLite | In-memory store seeded from `src/api/seed.json`, persisted to `localStorage` |
| Excel parsed server-side with openpyxl | Upload is accepted and validated, then the bundled sample parse is returned |
| Task generation in `task_generator.py` | Pre-generated task lists shipped in the seed |
| `.xlsx` / `.json` export from the server | Generated in the browser (SheetJS for xlsx, `Blob` for json) |
| `BrowserRouter` | `HashRouter`, so deep links survive GitHub Pages' static hosting |

Everything else — projects, tasks, filters, stats, inline editing, tabs — is the
real UI running against real-shaped data.

Data is per-visitor: edits live in that browser's `localStorage` and are wiped by
the **Reset demo** button in the header.

## Seed data

Four sample projects, all fictional:

| Number | Project | Tasks | Hours |
| --- | --- | --- | --- |
| 25-0123 | Riverside Medical Center — Electrical | 64 | 72.5 |
| 25-0188 | Harborview Office Tower | 307 | — (blank, template-generated) |
| 24-0942 | Lakeside Distribution Center | 64 | 174.0 |
| 25-0210 | Cedar Ridge Data Hall | 0 | — (awaiting estimation) |

To change the sample data, edit `src/api/seed.json` and rebuild.

## Publishing to GitHub Pages

1. Create a new **public** repo on GitHub (any name, e.g. `task-planner-demo`).
2. From this folder:

   ```bash
   git init
   git add .
   git commit -m "Static demo build"
   git branch -M main
   git remote add origin https://github.com/<your-username>/<repo-name>.git
   git push -u origin main
   ```

3. On GitHub: **Settings → Pages → Build and deployment → Source → GitHub Actions**.
4. The included workflow (`.github/workflows/deploy.yml`) builds and publishes on
   every push to `main`. The first run takes about a minute; the URL appears
   under the **Actions** tab and in **Settings → Pages**.

The workflow passes the repo name to Vite as `VITE_BASE`, so the site works at a
`/<repo-name>/` sub-path without any manual config.

## Running locally

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # production build into dist/
npm run preview  # serve the production build
```
