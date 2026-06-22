# MongoDB Atlas Free Setup

MongoDB Atlas offers an M0 free tier suitable for development, prototypes and a small internal beta.

## 1. Create an Atlas account and project

1. Sign in to MongoDB Atlas.
2. Create a project, for example `Emailer Builder`.
3. Create a database deployment.
4. Select the free M0 option when available.
5. Choose a region near your Vercel Function region/users.

## 2. Create a database user

Open **Database Access** and create an application database user.

Use:

- A unique username
- A long generated password
- Read/write access to the application database

Do not use your Atlas website account password in the connection string.

## 3. Configure Network Access

For local development, add your current public IP.

For Vercel Functions, outbound IPs are not normally fixed on a basic deployment. A common starting configuration is:

```text
0.0.0.0/0
```

This allows connections from anywhere, so the database username/password must be strong and kept only in environment variables. Restrict networking further when your hosting plan supports stable egress/private networking.

## 4. Copy the connection string

Choose **Connect → Drivers → Node.js** and copy the SRV URI. It looks similar to:

```text
mongodb+srv://emailer_user:<password>@cluster0.xxxxx.mongodb.net/?retryWrites=true&w=majority
```

Replace `<password>` with the database-user password. URL-encode special characters in the password.

Add to `.env`:

```env
MONGODB_URI=mongodb+srv://emailer_user:ENCODED_PASSWORD@cluster0.xxxxx.mongodb.net/?retryWrites=true&w=majority
MONGODB_DB=emailer_builder
```

## 5. Test locally

Run:

```bash
npm run dev
```

Then open:

```text
http://localhost:8080/api/health
```

Expected:

```json
{
  "ok": true,
  "service": "emailer-builder",
  "storage": "mongodb"
}
```

The database and collections are created automatically after the first successful actions.

## 6. Data stored in Atlas

- User profile and Google identity reference
- Hashed server sessions
- Email projects and design JSON
- Reusable sections/blocks
- Uploaded-image metadata

Actual image files should be stored in an object/image service such as Cloudinary, not inside normal MongoDB documents.
