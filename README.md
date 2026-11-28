# RepoPulse — Popular GitHub Repository Discovery Platform

A full-stack web application (`frontend/` + `backend/` + `scripts/`) for discovering, inspecting, and organizing popular GitHub repositories.

## Directory Structure

- `backend/` — Node.js + Express REST API (`/api/health`, `/api/meta`, `/api/repos`, `/api/repos/:owner/:repo`, `/api/repos/lookup`, `/api/collections`, `/api/bookmarks`) with GitHub API live proxy, disk caching (`backend/data/cache.json`), persistent user collections (`backend/data/store.json`), and a curated high-signal index (`backend/data/curatedRepos.js`).
- `frontend/` — React + Vite application featuring instant command search (`Ctrl+K`), Live GitHub search toggle, discovery modes (`All-Time Legends`, `Rising Fast`, `AI & LLM Boom`, `Hidden Gems`, `Community Spotlight`, `Live GitHub Search`), language distribution pulse bar, Grid/Table views, README Inspector Drawer, and Awesome-List Markdown export.
- `scripts/` — Unified development runner (`scripts/dev.mjs`) and end-to-end API/serving check (`scripts/verify.mjs`).

## Quick Start

```bash
# 1. Install all dependencies
npm run install:all

# 2. Run both backend (port 3001) and frontend (port 5173)
npm run dev

# Or build frontend and serve everything from backend on port 3001:
npm run build
npm start
```

Run verification checks (after `npm run build`):

```bash
npm test
```

## Environment Variables

Copy `.env.example` to `.env` (or export variables in your deployment platform):

- `PORT` — HTTP port for the Express server (default: `3001`).
- `GITHUB_TOKEN` — Optional GitHub Personal Access Token to raise GitHub REST API rate limits from 60/hr to 5,000/hr.

## Deployment

RepoPulse runs as a single Node.js service in production: `backend/server.js` serves both the `/api/*` endpoints and the built static bundle in `frontend/dist/`.

- **Render**: Includes [`render.yaml`](render.yaml) for one-click Blueprint deployment with `/api/health` checks.
- **Docker**: Build and run with the included [`Dockerfile`](Dockerfile):
  ```bash
  docker build -t repopulse .
  docker run -p 3001:3001 -e GITHUB_TOKEN=your_token repopulse
  ```
- **CI**: [`.github/workflows/ci.yml`](.github/workflows/ci.yml) installs dependencies, builds the frontend, and runs `npm test` on pushes and pull requests to `main`.

## Pushing to GitHub

```bash
git remote add origin https://github.com/<your-username>/<your-repo>.git
git push -u origin main
```
