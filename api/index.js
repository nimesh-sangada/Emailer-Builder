'use strict';

const { ObjectId } = require('mongodb');
const { getDb } = require('../lib/db');
const {
  allowedDomain,
  createSession,
  currentUser,
  destroySession,
  verifyGoogleCredential
} = require('../lib/auth');
const { cloudinaryConfigured, uploadImage, deleteImage } = require('../lib/cloudinary');

const MAX_BODY_BYTES = 8 * 1024 * 1024;

function sendJson(res, status, body, headers = {}) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  for (const [key, value] of Object.entries(headers)) res.setHeader(key, value);
  res.end(JSON.stringify(body));
}

async function readBody(req) {
  if (req.body && typeof req.body === 'object' && !Buffer.isBuffer(req.body)) return req.body;
  if (typeof req.body === 'string') {
    try { return JSON.parse(req.body); }
    catch { throw Object.assign(new Error('Invalid JSON body.'), { status: 400 }); }
  }

  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on('data', chunk => {
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
        reject(Object.assign(new Error('Request body is too large.'), { status: 413 }));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      if (!chunks.length) return resolve({});
      try { resolve(JSON.parse(Buffer.concat(chunks).toString('utf8'))); }
      catch { reject(Object.assign(new Error('Invalid JSON body.'), { status: 400 })); }
    });
    req.on('error', reject);
  });
}

function pathname(req) {
  const rewrittenRoute = req.query?.route;
  if (rewrittenRoute) {
    const route = Array.isArray(rewrittenRoute) ? rewrittenRoute.join('/') : String(rewrittenRoute);
    return `/api/${route.replace(/^\/+/, '')}`;
  }
  return new URL(req.url, `http://${req.headers.host || 'localhost'}`).pathname;
}

function methodNotAllowed(res) {
  return sendJson(res, 405, { error: 'Method not allowed.' });
}

function objectId(value) {
  if (!ObjectId.isValid(String(value))) return null;
  return new ObjectId(String(value));
}

function cleanName(value, fallback, max = 120) {
  return String(value || fallback).trim().slice(0, max) || fallback;
}

function projectOutput(doc, includeData = true) {
  const result = {
    id: doc._id.toString(),
    name: doc.name,
    createdAt: doc.createdAt instanceof Date ? doc.createdAt.toISOString() : doc.createdAt,
    updatedAt: doc.updatedAt instanceof Date ? doc.updatedAt.toISOString() : doc.updatedAt
  };
  if (includeData) result.data = doc.data || {};
  return result;
}

function blockOutput(doc) {
  return {
    id: doc._id.toString(),
    name: doc.name,
    category: doc.category,
    data: doc.data,
    createdAt: doc.createdAt instanceof Date ? doc.createdAt.toISOString() : doc.createdAt,
    updatedAt: doc.updatedAt instanceof Date ? doc.updatedAt.toISOString() : doc.updatedAt
  };
}

function assetOutput(doc) {
  return {
    id: doc._id.toString(),
    name: doc.name,
    url: doc.url,
    alt: doc.alt || '',
    mime: doc.mime || '',
    size: doc.size || 0,
    width: doc.width || 0,
    height: doc.height || 0,
    createdAt: doc.createdAt instanceof Date ? doc.createdAt.toISOString() : doc.createdAt
  };
}

function requireSameOrigin(req) {
  if (!['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method)) return;
  const origin = req.headers.origin;
  if (!origin) return;
  let originHost = '';
  try { originHost = new URL(origin).host; } catch {}
  if (!originHost || originHost !== req.headers.host) {
    throw Object.assign(new Error('Cross-origin request blocked.'), { status: 403 });
  }
}

async function requireUser(req, res) {
  const user = await currentUser(req);
  if (!user) {
    sendJson(res, 401, { error: 'Authentication required.' });
    return null;
  }
  return user;
}

async function handleConfig(req, res) {
  if (req.method !== 'GET') return methodNotAllowed(res);
  return sendJson(res, 200, {
    googleClientId: String(process.env.GOOGLE_CLIENT_ID || ''),
    allowedDomain: allowedDomain(),
    assetUploadEnabled: cloudinaryConfigured()
  });
}

async function handleGoogleLogin(req, res) {
  if (req.method !== 'POST') return methodNotAllowed(res);
  requireSameOrigin(req);
  const body = await readBody(req);
  const profile = await verifyGoogleCredential(body.credential);
  const db = await getDb();
  const now = new Date();

  const users = db.collection('users');
  let user = await users.findOne({
    $or: [{ googleSub: profile.googleSub }, { email: profile.email }]
  });
  const profileUpdate = {
    googleSub: profile.googleSub,
    email: profile.email,
    name: profile.name,
    picture: profile.picture,
    domain: profile.domain,
    updatedAt: now,
    lastLoginAt: now,
    disabled: false
  };

  if (user) {
    await users.updateOne({ _id: user._id }, { $set: profileUpdate });
    user = { ...user, ...profileUpdate };
  } else {
    const document = { ...profileUpdate, createdAt: now };
    const result = await users.insertOne(document);
    user = { ...document, _id: result.insertedId };
  }

  const session = await createSession(req, user._id);

  return sendJson(res, 200, {
    user: {
      id: user._id.toString(),
      name: user.name,
      email: user.email,
      picture: user.picture || ''
    }
  }, { 'Set-Cookie': session.cookie });
}

async function handleAuthStatus(req, res) {
  if (req.method !== 'GET') return methodNotAllowed(res);
  const user = await currentUser(req);
  return sendJson(res, 200, { authenticated: Boolean(user), user });
}

async function handleLogout(req, res) {
  if (req.method !== 'POST') return methodNotAllowed(res);
  requireSameOrigin(req);
  const cookie = await destroySession(req);
  return sendJson(res, 200, { ok: true }, { 'Set-Cookie': cookie });
}

async function handleProjects(req, res, user, projectId) {
  const db = await getDb();
  const collection = db.collection('projects');

  if (!projectId && req.method === 'GET') {
    const docs = await collection.find({ userId: user._id }).sort({ updatedAt: -1 }).project({ data: 0 }).toArray();
    return sendJson(res, 200, { projects: docs.map(doc => projectOutput(doc, false)) });
  }

  if (!projectId && req.method === 'POST') {
    requireSameOrigin(req);
    const body = await readBody(req);
    const now = new Date();
    const data = body.data && typeof body.data === 'object' ? body.data : {};
    const document = {
      userId: user._id,
      name: cleanName(body.name || data.projectName, 'Untitled email'),
      data,
      createdAt: now,
      updatedAt: now
    };
    const result = await collection.insertOne(document);
    document._id = result.insertedId;
    return sendJson(res, 201, { project: projectOutput(document) });
  }

  const _id = objectId(projectId);
  if (!_id) return sendJson(res, 404, { error: 'Project not found.' });
  const existing = await collection.findOne({ _id, userId: user._id });
  if (!existing) return sendJson(res, 404, { error: 'Project not found.' });

  if (req.method === 'GET') return sendJson(res, 200, { project: projectOutput(existing) });

  if (req.method === 'PUT') {
    requireSameOrigin(req);
    const body = await readBody(req);
    const data = body.data && typeof body.data === 'object' ? body.data : existing.data;
    const update = {
      name: cleanName(body.name || data?.projectName, existing.name),
      data,
      updatedAt: new Date()
    };
    await collection.updateOne({ _id, userId: user._id }, { $set: update });
    return sendJson(res, 200, { project: projectOutput({ ...existing, ...update }) });
  }

  if (req.method === 'DELETE') {
    requireSameOrigin(req);
    await collection.deleteOne({ _id, userId: user._id });
    return sendJson(res, 200, { ok: true });
  }

  return methodNotAllowed(res);
}

async function handleBlocks(req, res, user, blockId) {
  const db = await getDb();
  const collection = db.collection('blocks');

  if (!blockId && req.method === 'GET') {
    const docs = await collection.find({ userId: user._id }).sort({ updatedAt: -1 }).toArray();
    return sendJson(res, 200, { blocks: docs.map(blockOutput) });
  }

  if (!blockId && req.method === 'POST') {
    requireSameOrigin(req);
    const body = await readBody(req);
    if (!body.data || typeof body.data !== 'object') return sendJson(res, 400, { error: 'Block data is required.' });
    const now = new Date();
    const document = {
      userId: user._id,
      name: cleanName(body.name, 'Reusable block', 100),
      category: cleanName(body.category, 'Custom', 50),
      data: body.data,
      createdAt: now,
      updatedAt: now
    };
    const result = await collection.insertOne(document);
    document._id = result.insertedId;
    return sendJson(res, 201, { block: blockOutput(document) });
  }

  const _id = objectId(blockId);
  if (!_id) return sendJson(res, 404, { error: 'Block not found.' });
  if (req.method === 'DELETE') {
    requireSameOrigin(req);
    const result = await collection.deleteOne({ _id, userId: user._id });
    if (!result.deletedCount) return sendJson(res, 404, { error: 'Block not found.' });
    return sendJson(res, 200, { ok: true });
  }
  return methodNotAllowed(res);
}

async function handleAssets(req, res, user, assetId) {
  const db = await getDb();
  const collection = db.collection('assets');

  if (!assetId && req.method === 'GET') {
    const docs = await collection.find({ userId: user._id }).sort({ createdAt: -1 }).toArray();
    return sendJson(res, 200, { assets: docs.map(assetOutput) });
  }

  if (!assetId && req.method === 'POST') {
    requireSameOrigin(req);
    const body = await readBody(req);
    const name = cleanName(body.name, 'Email image', 140);
    const uploaded = await uploadImage({ dataUrl: body.dataUrl, filename: name, userId: user.id });
    const document = {
      userId: user._id,
      name,
      alt: String(body.alt || '').trim().slice(0, 300),
      url: uploaded.url,
      cloudinaryPublicId: uploaded.publicId,
      mime: uploaded.mime,
      size: uploaded.bytes,
      width: uploaded.width,
      height: uploaded.height,
      createdAt: new Date()
    };
    const result = await collection.insertOne(document);
    document._id = result.insertedId;
    return sendJson(res, 201, { asset: assetOutput(document) });
  }

  const _id = objectId(assetId);
  if (!_id) return sendJson(res, 404, { error: 'Asset not found.' });
  if (req.method === 'DELETE') {
    requireSameOrigin(req);
    const asset = await collection.findOne({ _id, userId: user._id });
    if (!asset) return sendJson(res, 404, { error: 'Asset not found.' });
    await collection.deleteOne({ _id, userId: user._id });
    await deleteImage(asset.cloudinaryPublicId).catch(error => console.error(error));
    return sendJson(res, 200, { ok: true });
  }
  return methodNotAllowed(res);
}

module.exports = async function handler(req, res) {
  try {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'same-origin');

    if (req.method === 'OPTIONS') return sendJson(res, 204, {});

    const path = pathname(req);
    if (path === '/api/health') {
      if (req.method !== 'GET') return methodNotAllowed(res);
      await getDb();
      return sendJson(res, 200, { ok: true, service: 'emailer-builder', storage: 'mongodb' });
    }
    if (path === '/api/config') return handleConfig(req, res);
    if (path === '/api/auth/google') return handleGoogleLogin(req, res);
    if (path === '/api/auth/status') return handleAuthStatus(req, res);
    if (path === '/api/auth/logout') return handleLogout(req, res);

    const user = await requireUser(req, res);
    if (!user) return;

    const projectMatch = path.match(/^\/api\/projects(?:\/([^/]+))?$/);
    if (projectMatch) return handleProjects(req, res, user, projectMatch[1] && decodeURIComponent(projectMatch[1]));

    const blockMatch = path.match(/^\/api\/blocks(?:\/([^/]+))?$/);
    if (blockMatch) return handleBlocks(req, res, user, blockMatch[1] && decodeURIComponent(blockMatch[1]));

    const assetMatch = path.match(/^\/api\/assets(?:\/([^/]+))?$/);
    if (assetMatch) return handleAssets(req, res, user, assetMatch[1] && decodeURIComponent(assetMatch[1]));

    return sendJson(res, 404, { error: 'API endpoint not found.' });
  } catch (error) {
    console.error(error);
    if (!res.headersSent) return sendJson(res, error.status || 500, { error: error.message || 'Unexpected server error.' });
    res.end();
  }
};
