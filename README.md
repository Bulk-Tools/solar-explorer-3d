# Solar Explorer 3D — Website

Solar Explorer 3D is an interactive, physics-driven 3D spaceflight and
Solar System exploration simulator. It runs in a web browser — no
install, no account. Fly the Space Shuttle and a deep-space shuttle
through the real Solar System, with real physics and real astronomical
data (JPL Horizons).

**Live site:** coming soon on Vercel (this branch is the website
foundation; the live address will be recorded here once the first
deployment is up).

## Project specification

- [Website Specification](https://github.com/Bulk-Tools/solar-explorer-3d/blob/main/docs/MASTER_SPEC.md)
  — the full product, physics, astronomy, rendering, performance and
  validation requirements live in `docs/MASTER_SPEC.md` in this repo.
- [Architecture](docs/ARCHITECTURE.md)
- [Roadmap](docs/ROADMAP.md)
- [Testing strategy](docs/TESTING.md)
- [Development ledger](docs/DEVELOPMENT_LEDGER.md)

## Website project

The website is a static site: strict TypeScript + Three.js (WebGL 2),
built with Vite. The simulation (6DOF flight, Newtonian gravity,
orbital mechanics, JPL ephemeris) and the rendering live in `src/`.
There is no server code and no APK. The site is deployed on Vercel.

### Requirements

- Node.js 22 or later

### Run locally

    npm ci
    npm test
    npm run build

`npm run build` writes the static site to `dist/`. Serve it with any
static file server.

### Deployment

Every push runs CI (tests + build). Merges to `main` deploy to the live
site on Vercel automatically. Every pull request gets a preview link.

## Security

Never commit a password, token, `.env` file or secret value.

## Development status

Website foundation branch (`feature/website-foundation`): the Android
code is removed; the TypeScript web engine (Milestones 1–6: flight,
gravity, JPL data, catalogue, free navigation, pinch zoom, visible
turns) is now the website at the repo root. Milestone 7 (deep-space
navigation, transfers, mission planning) is next.
