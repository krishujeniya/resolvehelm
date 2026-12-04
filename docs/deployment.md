# ResolveHelm Deployment

> **Updated:** The backend is deployed as a Cloudflare Worker and the frontend
> as a Cloudflare Pages site. The previous Vercel + GitHub Pages deployment
> described in earlier revisions of this document has been retired.

## Current URLs

- **Frontend:** `https://resolvehelm.pages.dev`
- **Backend API:** `https://resolvehelm.krishujeniya.workers.dev`

## Deploy

Deployment runs through GitHub Actions on push to `main` using
`CLOUDFLARE_API_TOKEN` / `CLOUDFLARE_ACCOUNT_ID` repository secrets and Wrangler.
See `.github/workflows/` for the exact commands.
