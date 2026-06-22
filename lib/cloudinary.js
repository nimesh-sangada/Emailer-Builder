'use strict';

const crypto = require('crypto');

function cloudinaryConfigured() {
  return Boolean(
    process.env.CLOUDINARY_CLOUD_NAME &&
    process.env.CLOUDINARY_API_KEY &&
    process.env.CLOUDINARY_API_SECRET
  );
}

function signature(params) {
  const content = Object.keys(params)
    .sort()
    .map(key => `${key}=${params[key]}`)
    .join('&');
  return crypto
    .createHash('sha1')
    .update(`${content}${process.env.CLOUDINARY_API_SECRET}`)
    .digest('hex');
}

function parseDataUrl(dataUrl) {
  const match = String(dataUrl || '').match(/^data:(image\/(?:png|jpeg|gif|webp));base64,([A-Za-z0-9+/=]+)$/);
  if (!match) throw Object.assign(new Error('Upload a PNG, JPG, GIF or WebP image.'), { status: 400 });
  const buffer = Buffer.from(match[2], 'base64');
  if (!buffer.length || buffer.length > 2 * 1024 * 1024) {
    throw Object.assign(new Error('Image must be smaller than 2 MB.'), { status: 400 });
  }
  return { mime: match[1], buffer };
}

async function uploadImage({ dataUrl, filename, userId }) {
  if (!cloudinaryConfigured()) {
    throw Object.assign(new Error('Cloud image storage is not configured. Add Cloudinary variables or use a public HTTPS image URL.'), { status: 503 });
  }

  const { mime, buffer } = parseDataUrl(dataUrl);
  const timestamp = Math.floor(Date.now() / 1000);
  const folder = `emailer-builder/${String(userId)}`;
  const params = { folder, timestamp };
  const form = new FormData();
  form.append('file', new Blob([buffer], { type: mime }), filename || 'email-image');
  form.append('api_key', process.env.CLOUDINARY_API_KEY);
  form.append('timestamp', String(timestamp));
  form.append('folder', folder);
  form.append('signature', signature(params));

  const response = await fetch(`https://api.cloudinary.com/v1_1/${encodeURIComponent(process.env.CLOUDINARY_CLOUD_NAME)}/image/upload`, {
    method: 'POST',
    body: form
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw Object.assign(new Error(result?.error?.message || 'Image upload failed.'), { status: 502 });
  }

  return {
    url: result.secure_url,
    publicId: result.public_id,
    width: result.width,
    height: result.height,
    bytes: result.bytes,
    format: result.format,
    mime
  };
}

async function deleteImage(publicId) {
  if (!cloudinaryConfigured() || !publicId) return;
  const timestamp = Math.floor(Date.now() / 1000);
  const params = { public_id: publicId, timestamp };
  const form = new URLSearchParams({
    public_id: publicId,
    timestamp: String(timestamp),
    api_key: process.env.CLOUDINARY_API_KEY,
    signature: signature(params)
  });
  const response = await fetch(`https://api.cloudinary.com/v1_1/${encodeURIComponent(process.env.CLOUDINARY_CLOUD_NAME)}/image/destroy`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: form
  });
  if (!response.ok) console.error('Cloudinary delete failed for', publicId, response.status);
}

module.exports = { cloudinaryConfigured, uploadImage, deleteImage };
