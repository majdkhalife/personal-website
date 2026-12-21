# majdkhalife.com

My site: a project hub for robotics, vision and AI work, plus small health and training tools that run in the browser.

## Develop
```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # type-check + production build into dist/
```
Node 20.19+ is required (Vite 7).

## Add a project
Add an entry to `src/data/projects.ts`. It gets a card on the home page and a page at `/projects/<slug>`. To give it an interactive tool, build the component in `src/tools/`, register it in the `tools` map in `src/pages/ProjectPage.tsx`, and set `tool` on the project.

## Deploy
Pushing to `main` builds and deploys to GitHub Pages (`.github/workflows/static.yml`). The workflow copies `index.html` to `404.html` so project URLs work when opened directly.
