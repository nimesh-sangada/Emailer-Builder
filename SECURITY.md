# Security Notes

- There is no password registration or password login.
- Google ID tokens are verified on the backend using the configured OAuth Client ID.
- Access requires a verified email and an exact Google Workspace `hd` domain match.
- The `hd` value supplied to the browser is only a sign-in hint; the backend performs the real access check.
- Session tokens are random, stored only in HttpOnly cookies and persisted in MongoDB as SHA-256 hashes.
- Session records expire through a MongoDB TTL index.
- Mutating API requests reject mismatched browser origins.
- User queries always include the authenticated MongoDB user ID.
- Cloudinary API secrets remain server-side.
- `.env` is ignored by Git.

Before a broad production launch, also add:

- Admin role and user-disable interface
- Audit event collection
- Rate limiting backed by Redis/KV
- Data-retention policy
- Database backup/restore plan
- Error monitoring
- Security review and penetration testing
- Organisation privacy and acceptable-use policies
