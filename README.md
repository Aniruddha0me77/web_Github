# My Drive — Private Cloud Storage

Liquid-glass cloud drive built with **Next.js 16 (App Router)**, **React 19**, **TypeScript** and **Tailwind CSS v4**.

## Features

- Sign up with Gmail, name and a shared access password (set by you)
- Log in with name + Gmail and a one-time code sent by email (2-step verification, no password)
- File manager with folders, uploads of any file type, downloads
- In-browser preview for images, video, audio and PDFs
- Live count of people currently signed in
- Continuously animated fluid background (WebGL)

## Setup

1. Install dependencies: `pnpm install`
2. Copy `.env.example` to `.env.local` and fill in every value
3. Start the dev server: `pnpm dev`, then open http://localhost:3000

Database tables are created automatically on first request.

## Environment variables

| Name | Purpose |
| --- | --- |
| `DATABASE_URL` | Postgres connection string (Neon recommended) |
| `BLOB_READ_WRITE_TOKEN` | Vercel Blob token for file storage |
| `RESEND_API_KEY` | Resend API key for sending verification codes |
| `EMAIL_FROM` | Sender address, e.g. `My Drive <drive@yourdomain.com>` (optional) |
| `SIGNUP_PASSWORD` | The shared access password everyone uses to create an account |

## Folder structure

```
app/
  actions/auth.ts            Sign-up, login and code-verification server actions
  api/drive/                 List folders and files
  api/folders/               Create, rename, delete folders
  api/files/                 File metadata, delete, streaming content
  api/upload/                Upload handler (Vercel Blob)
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
  db.ts                      Postgres client and schema
  session.ts                 Cookie sessions
  security.ts                Hashing and code helpers
  email.ts                   Verification email sender
  api.ts                     Shared API route helpers
```
