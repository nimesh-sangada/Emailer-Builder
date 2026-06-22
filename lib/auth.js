'use strict';

const crypto = require('crypto');
const { ObjectId } = require('mongodb');
const { OAuth2Client } = require('google-auth-library');
const { getDb } = require('./db');

const COOKIE_NAME = 'emailer_session';
const SESSION_DAYS = Number(process.env.SESSION_DAYS || 7);

function allowedDomain() {
  return String(process.env.ALLOWED_GOOGLE_DOMAIN || 'socialbeat.in').trim().toLowerCase().replace(/^@/, '');
}

function parseCookies(req) {
  const header = req.headers.cookie || '';
  const result = {};
  for (const part of header.split(';')) {
    const index = part.indexOf('=');
    if (index < 0) continue;
    const key = decodeURIComponent(part.slice(0, index).trim());
    const value = decodeURIComponent(part.slice(index + 1).trim());
    result[key] = value;
  }
  return result;
}

function tokenHash(token) {
  return crypto.createHash('sha256').update(String(token)).digest('hex');
}

function shouldUseSecureCookie(req) {
  if (process.env.COOKIE_SECURE === 'false') return false;
  if (process.env.COOKIE_SECURE === 'true') return true;
  return req.headers['x-forwarded-proto'] === 'https' || process.env.VERCEL === '1';
}

function sessionCookie(req, token, maxAgeSeconds) {
  const parts = [
    `${COOKIE_NAME}=${encodeURIComponent(token)}`,
    'HttpOnly',
    'SameSite=Lax',
    'Path=/',
    `Max-Age=${Math.max(0, maxAgeSeconds)}`
  ];
  if (shouldUseSecureCookie(req)) parts.push('Secure');
  return parts.join('; ');
}

async function createSession(req, userId) {
  const db = await getDb();
  const token = crypto.randomBytes(32).toString('base64url');
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 86400000);
  await db.collection('sessions').insertOne({
    tokenHash: tokenHash(token),
    userId: new ObjectId(userId),
    createdAt: new Date(),
    expiresAt
  });
  return {
    cookie: sessionCookie(req, token, SESSION_DAYS * 86400),
    expiresAt
  };
}

async function currentUser(req) {
  const token = parseCookies(req)[COOKIE_NAME];
  if (!token) return null;

  const db = await getDb();
  const session = await db.collection('sessions').findOne({
    tokenHash: tokenHash(token),
    expiresAt: { $gt: new Date() }
  });
  if (!session) return null;

  const user = await db.collection('users').findOne({ _id: session.userId });
  if (!user || user.disabled) return null;

  return {
    _id: user._id,
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    picture: user.picture || ''
  };
}

async function destroySession(req) {
  const token = parseCookies(req)[COOKIE_NAME];
  if (token) {
    const db = await getDb();
    await db.collection('sessions').deleteOne({ tokenHash: tokenHash(token) });
  }
  return sessionCookie(req, '', 0);
}

async function verifyGoogleCredential(credential) {
  const clientId = String(process.env.GOOGLE_CLIENT_ID || '').trim();
  if (!clientId) throw Object.assign(new Error('Google Sign-In is not configured.'), { status: 503 });
  if (!credential) throw Object.assign(new Error('Google credential is required.'), { status: 400 });

  const client = new OAuth2Client(clientId);
  let ticket;
  try {
    ticket = await client.verifyIdToken({ idToken: credential, audience: clientId });
  } catch {
    throw Object.assign(new Error('Google Sign-In could not be verified.'), { status: 401 });
  }

  const payload = ticket.getPayload();
  const domain = allowedDomain();
  const email = String(payload?.email || '').trim().toLowerCase();
  const emailDomain = email.includes('@') ? email.split('@').pop() : '';

  if (!payload?.sub || payload.email_verified !== true) {
    throw Object.assign(new Error('A verified Google account is required.'), { status: 403 });
  }

  // `hd` is authoritative for Google Workspace hosted-domain membership.
  if (String(payload.hd || '').toLowerCase() !== domain || emailDomain !== domain) {
    throw Object.assign(new Error(`Only verified @${domain} Google Workspace accounts can sign in.`), { status: 403 });
  }

  return {
    googleSub: payload.sub,
    email,
    name: String(payload.name || email.split('@')[0]).slice(0, 120),
    picture: String(payload.picture || '').slice(0, 1000),
    domain
  };
}

module.exports = {
  allowedDomain,
  createSession,
  currentUser,
  destroySession,
  verifyGoogleCredential
};
