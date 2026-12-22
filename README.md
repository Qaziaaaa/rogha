# Rogha (روغه)

An intellectual community club bringing curious and thoughtful minds together for conversations, debates, and gatherings in unconventional spaces.

## Features

- Event listings, event details, and online registration with payment screenshot upload
- Gallery of past gatherings
- About page and community information
- Admin dashboard for managing events, registrations, gallery, and site settings
- MongoDB persistence with an in-memory fallback for local development

## Tech Stack

- React 19 + Vite + TypeScript
- Tailwind CSS
- Express + MongoDB
- Firebase hosting/serverless entrypoint (`api/index.ts`)

## Run Locally

**Prerequisites:** Node.js

1. Install dependencies:
   `npm install --legacy-peer-deps`
2. Copy `.env.example` to `.env` and configure the required values (optional for local in-memory mode):
   - `APP_URL` — public base URL of the app
   - `MONGODB_URI` — MongoDB connection string
   - `MONGODB_DB_NAME` — database name (default: `Rogha`)
   - `ADMIN_EMAIL`, `ADMIN_PASSWORD` — admin login credentials
   - `SESSION_SECRET` — secret for signing admin sessions
3. Run the app:
   `npm run dev`

The app runs at `http://localhost:3000`.

## Scripts

- `npm run dev` — start development server
- `npm run build` — create production build
- `npm run preview` — preview production build
- `npm run lint` — run TypeScript type checking
