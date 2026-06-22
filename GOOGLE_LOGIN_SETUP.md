# Google Workspace Login Setup

## 1. Use the correct Google account

Create the OAuth project using an account that can manage a Google Cloud project. Ideally, the project should belong to the `socialbeat.in` Google Workspace organisation.

## 2. Create a Google Cloud project

1. Open Google Cloud Console.
2. Create a new project, for example `Social Beat Emailer Builder`.
3. Open **Google Auth Platform**.

Depending on the current console UI, you may see pages named Branding, Audience, Data Access and Clients.

## 3. Configure the consent screen

Add:

- App name: `Emailer Builder Studio`
- User support email
- Developer contact email

For Audience:

- Select **Internal** when the Cloud project belongs to the `socialbeat.in` Workspace organisation and the option is available.
- Otherwise select **External** for development. The application backend will still block every domain except `socialbeat.in`.

Do not rely only on the consent-screen audience. The project verifies the Google token and hosted-domain claim on the server.

## 4. Create a Web OAuth Client

1. Go to **Google Auth Platform → Clients**.
2. Create client.
3. Application type: **Web application**.
4. Name: `Emailer Builder Web`.

Add these **Authorized JavaScript origins**:

```text
http://localhost:8080
```

After the Vercel deployment is available, also add its exact production origin:

```text
https://your-project.vercel.app
```

When a custom domain is connected, add it too:

```text
https://emailer.socialbeat.in
```

This project uses the Google Identity Services JavaScript callback/popup flow. It does not require an OAuth redirect URI for its current implementation.

## 5. Copy the Client ID

It looks similar to:

```text
1234567890-xxxxxxxxxxxxxxxx.apps.googleusercontent.com
```

Add it to `.env`:

```env
GOOGLE_CLIENT_ID=1234567890-xxxxxxxxxxxxxxxx.apps.googleusercontent.com
ALLOWED_GOOGLE_DOMAIN=socialbeat.in
```

## 6. Local test

Start the application and open:

```text
http://localhost:8080
```

Select **Sign in with Google** and use a verified `@socialbeat.in` Google Workspace account.

Expected behaviour:

- `nimesh@socialbeat.in`: accepted when it is hosted by Google Workspace.
- `someone@gmail.com`: rejected.
- `someone@anothercompany.com`: rejected.
- A non-Google mailbox using `@socialbeat.in`: rejected because Google cannot provide the expected Workspace hosted-domain claim.

## 7. Common errors

### Origin not allowed

Add the exact scheme and hostname to Authorized JavaScript origins. Ports matter locally.

Correct:

```text
http://localhost:8080
```

Different and therefore not equivalent:

```text
http://localhost:3000
http://127.0.0.1:8080
```

### App not configured

Check that `GOOGLE_CLIENT_ID` exists in `.env` locally and in Vercel environment variables in production.

### Organisation account rejected

Confirm:

- The email ends exactly in `@socialbeat.in`.
- The account is actually managed by Social Beat's Google Workspace.
- `ALLOWED_GOOGLE_DOMAIN` has no typo.
- The Google Workspace admin has not blocked the OAuth app.
