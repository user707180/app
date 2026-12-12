# Project manager

A private admin tool for a designer to manage showcase projects and their images.
It's the frontend for a Laravel REST API (Sanctum bearer tokens): sign in,
create projects, and fill numbered image slots (12 per slide) by dragging,
clicking or choosing files.

**Live:** https://app.mydomain.com · **Staging:** https://staging-app.mydomain.com

## Features

- Login and registration; admins get the project tools, other users a welcome page
- Compact, paginated project list with create, edit and delete
- Slug generated from the name, editable, with a warning about links
- Slot grid: slides of 12, a separate preview area, "+ Add slide"
- Batch upload with validation, progress, retry and cancel; images are never altered
- Drag, click or type to place images; swap, replace and delete uploaded ones
- Light, dark or system theme; usable on touch screens; keyboard accessible
- Admin user list: change who is an admin (never your own role); sign in with a username

## Stack

Vite · React · TypeScript · Tailwind CSS · React Router · TanStack Query · Axios ·
dnd-kit · Vitest and Testing Library · GitHub Actions

## Development

    nvm use            # Node version from .nvmrc
    npm ci
    npm run dev        # talks to the STAGING API (see .env.development)

    npm test           # unit and integration tests
    npm run lint && npm run typecheck && npm run format:check

## How it is built and shipped

- **One build for every environment.** The API URL is not baked in: the app reads
  `/config.json` at startup, and the deploy script writes it per environment.
- **Pipeline** (`.github/workflows`): pull requests run format, lint, types, tests
  and build. Merging to `main` builds once, deploys to staging automatically, then
  waits for manual approval before deploying the same artifact to production.
- **Releases** go to `releases/<timestamp>-<sha>` on the host and are activated by
  an atomic symlink switch; the five newest are kept, so a rollback is one `ln -sfn`.
- A smoke test confirms the new commit and API URL are live after every deploy.

## Project layout

    src/api        typed API client, error handling, requests
    src/auth       session state, route guards, token storage
    src/projects   project pages' building blocks, slot layout rules, image actions
    src/uploads    validation, upload queue and its state machine
    src/theme      light / dark / system
    deploy/        server-side deploy script
