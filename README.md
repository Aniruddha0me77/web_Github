# Private-Cloud

Liquid-glass cloud drive built with **Next.js 16 (App Router)**, **React 19**, **TypeScript** and **Tailwind CSS v4**.

## Features

- Sign in with Google (Gmail) through Firebase Authentication — no passwords or codes to type
- File manager with folders, uploads of any file type, downloads
- In-browser preview for images, video, audio and PDFs
- Live count of people currently signed in
- Continuously animated fluid background (WebGL)

## Setup

The site runs on Freebuff Sites (Cloudflare Workers) with its own D1 database (`DB`) and R2 file storage (`FILES`). No other database or storage keys are needed.

1. Install dependencies: `pnpm install`
2. Copy `.env.example` to `.env.local` and fill in the Firebase values
3. Build for Sites (`sites_setup prepare_next`), then run `pnpm exec wrangler dev --config freebuff.wrangler.jsonc`

Database tables are created automatically on first request.

## Environment variables

| Name | Purpose |
| --- | --- |
| `NEXT_PUBLIC_FIREBASE_*` | Firebase web app settings (6 values from Project settings → Your apps) |


## Folder structure

```
app/
  actions/auth.ts            Google sign-in and sign-out server actions
  api/drive/                 List folders and files
  api/folders/               Create, rename, delete folders
  api/files/                 File metadata, delete, streaming content
  api/upload/                Upload handler (R2 file storage)
  api/presence/              Live signed-in user count
  drive/page.tsx             File manager page (protected)
  page.tsx                   Login / create account page
  layout.tsx, globals.css    Root layout and liquid-glass theme
components/
  auth/                      Auth panel, forms and fields
  drive/                     File manager UI, viewer, uploads, presence
  fluid-background.tsx       Animated WebGL background
  brand-mark.tsx             Pentagon logo
lib/
  db.ts                      D1 database helper and schema
  cloudflare.ts              D1 / R2 binding access
  session.ts                 Cookie sessions
  security.ts                Hashing and code helpers
  email.ts                   (removed — Firebase handles sign-in)
  api.ts                     Shared API route helpers
```
