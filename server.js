'use strict';

require('dotenv').config({ quiet: true });

const http = require('http');
const fs = require('fs');
const path = require('path');
const apiHandler = require('./api/index.js');

const ROOT = __dirname;
const PORT = Number(process.env.PORT || 8080);
const HOST = process.env.HOST || '127.0.0.1';

const mimeTypes = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon'
};

function serveFile(res, filepath) {
  if (!fs.existsSync(filepath) || !fs.statSync(filepath).isFile()) return false;
  const stat = fs.statSync(filepath);
  res.writeHead(200, {
    'Content-Type': mimeTypes[path.extname(filepath).toLowerCase()] || 'application/octet-stream',
    'Content-Length': stat.size,
    'Cache-Control': 'no-cache'
  });
  fs.createReadStream(filepath).pipe(res);
  return true;
}

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
    if (url.pathname.startsWith('/api/')) return apiHandler(req, res);

    const relative = url.pathname === '/' ? 'index.html' : url.pathname.replace(/^\/+/, '');
    const filepath = path.resolve(ROOT, relative);
    if (!filepath.startsWith(ROOT + path.sep)) {
      res.writeHead(403).end('Forbidden');
      return;
    }
    if (serveFile(res, filepath)) return;
    if (serveFile(res, path.join(ROOT, 'index.html'))) return;
    res.writeHead(404).end('Not found');
  } catch (error) {
    console.error(error);
    if (!res.headersSent) res.writeHead(500, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: error.message || 'Unexpected error.' }));
  }
});

server.listen(PORT, HOST, () => {
  console.log(`Emailer Builder running at http://${HOST}:${PORT}`);
  console.log(`Allowed Google Workspace domain: @${process.env.ALLOWED_GOOGLE_DOMAIN || 'socialbeat.in'}`);
});
