# Vercel Deployment

## Important plan check

Vercel Hobby is intended for personal/non-commercial use under Vercel's current terms. Because this application is restricted to a company organisation domain and is intended for employee use, use Vercel Pro or confirm another compliant hosting option before treating it as a real internal production system.

## 1. Push the project to GitHub

Create a private repository and upload the project files.

Do not upload:

```text
.env
node_modules
.vercel
```

## 2. Import into Vercel

1. Open Vercel dashboard.
2. Add New Project.
3. Import the GitHub repository.
4. Framework preset: `Other`.
5. No custom build command is required.

The root static files are served as the frontend. Requests under `/api/*` are rewritten to the Vercel Function in `api/index.js`.

## 3. Add environment variables

Add these for Production. Add them to Preview only when preview URLs also need to work.

```env
GOOGLE_CLIENT_ID=your-client-id.apps.googleusercontent.com
ALLOWED_GOOGLE_DOMAIN=socialbeat.in
MONGODB_URI=mongodb+srv://...
MONGODB_DB=emailer_builder
COOKIE_SECURE=true
SESSION_DAYS=7
```

Optional image uploads:

```env
CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=
```

## 4. Deploy once

Deploy and copy the stable production URL, for example:

```text
https://emailer-builder-yourteam.vercel.app
```

## 5. Add the Vercel origin to Google Cloud

Open the Web OAuth Client and add the exact production origin to Authorized JavaScript origins:

```text
https://emailer-builder-yourteam.vercel.app
```

Do not include a trailing path.

Preview deployment URLs change. Google login will work only on origins explicitly registered in the OAuth client. Prefer testing authentication on a stable production/custom domain.

## 6. Redeploy or refresh

Google OAuth configuration changes can take a short time to propagate. Refresh the deployment and sign in with a `@socialbeat.in` Workspace account.

## 7. Verify

Open:

```text
https://your-domain/api/health
```

Then test:

- Google Workspace login
- Rejection of personal Gmail
- Create project
- Save project
- Refresh browser and reopen project
- Save reusable block
- Logout and login again

## 8. Custom domain

When connecting a custom domain such as:

```text
https://emailer.socialbeat.in
```

also add that exact origin to the Google OAuth Client.

## 9. Image uploads

Vercel Function filesystems must not be treated as permanent image storage. Configure Cloudinary for the built-in upload library, or use public HTTPS URLs from an existing company CDN.
