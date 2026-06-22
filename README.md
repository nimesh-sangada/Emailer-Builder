# Emailer Builder Studio V5

A production-oriented visual email-template builder with:

- Google Workspace sign-in only
- Exact organisation-domain restriction (`socialbeat.in` by default)
- MongoDB Atlas persistence
- Vercel Functions deployment support
- Projects, reusable blocks, user records and asset metadata stored in MongoDB
- Optional Cloudinary image uploads
- Gmail/Outlook-safe email HTML generation
- No password registration or password login
- No send-test-email feature

## Access rule

The application accepts a user only when Google verifies all of the following:

1. The ID token is valid for this application's Google OAuth Client ID.
2. The Google email is verified.
3. The email ends with the configured domain.
4. The Google Workspace `hd` claim exactly matches the configured domain.

For example, with `ALLOWED_GOOGLE_DOMAIN=socialbeat.in`, `nimesh@socialbeat.in` may sign in only when it is a real Google Workspace identity for that hosted domain. Personal `@gmail.com` accounts and other domains are rejected by the backend.

## Quick local start

1. Complete `GOOGLE_LOGIN_SETUP.md`.
2. Complete `MONGODB_ATLAS_SETUP.md`.
3. Copy `.env.example` to `.env` and add your values.
4. Install and run:

```bash
npm install
npm run dev
```

Open:

```text
http://localhost:8080
```

## Required environment variables

```env
GOOGLE_CLIENT_ID=...
ALLOWED_GOOGLE_DOMAIN=socialbeat.in
MONGODB_URI=...
MONGODB_DB=emailer_builder
COOKIE_SECURE=false
```

Use `COOKIE_SECURE=true` on Vercel/HTTPS.

## Optional image uploads

Vercel's runtime filesystem is not persistent storage for uploaded email images. The project therefore uses Cloudinary when these variables are present:

```env
CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=
```

Without Cloudinary, the image-upload button is disabled. Users can still paste public HTTPS image URLs into image, social-icon and media elements.

MongoDB stores image metadata, not image binary files.

## MongoDB collections

The application creates and uses:

- `users`
- `sessions`
- `projects`
- `blocks`
- `assets`

Sessions are stored as SHA-256 token hashes. Session expiry uses a MongoDB TTL index.

## Commands

```bash
npm run dev
npm run check
npm start
```

## Deployment

See `VERCEL_DEPLOYMENT.md`.

## Important Vercel plan note

The code is technically Vercel-compatible. However, Vercel's Hobby plan is restricted to personal/non-commercial use. An internal company tool used by Social Beat staff should use Vercel Pro or another hosting plan/provider whose terms permit organisational use. Hobby can be used only when the deployment genuinely qualifies under Vercel's current terms.
