// server.mjs - simple static file server
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import url from 'node:url';

const server = createServer(async (req, res) => {
  try {
    // security headers
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'SAMEORIGIN');
    res.setHeader('Content-Security-Policy', "default-src 'self'; script-src 'self' 'unsafe-inline' https://unpkg.com; style-src 'self' 'unsafe-inline';");

    const parsed = url.parse(req.url);
    let pathname = parsed.pathname || '/';
    // spa fallback: serve index.html for all non-file paths
    if (pathname === '/' || (!path.extname(pathname))) pathname = '/index.html';
    const filePath = path.join(process.cwd(), pathname);
    const data = await readFile(filePath);
    const ext = path.extname(filePath).toLowerCase();
    const mime = {
      '.html': 'text/html',
      '.js': 'text/javascript',
      '.jsx': 'text/javascript',
      '.css': 'text/css',
      '.json': 'application/json',
      '.png': 'image/png',
      '.jpg': 'image/jpeg',
      '.ico': 'image/x-icon'
    }[ext] || 'application/octet-stream';
    res.writeHead(200, { 'Content-Type': mime });
    res.end(data);
  } catch (err) {
    res.writeHead(404, { 'Content-Type': 'text/plain' });
    res.end('Not found');
  }
});

// starts a simple http server locally on port 3000
server.listen(3000, '127.0.0.1', () => {
  console.log('Static server running on http://127.0.0.1:3000');
});

// run with `node server.mjs`