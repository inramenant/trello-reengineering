#!/usr/bin/env node
/**
 * Minimal static server that mirrors deploy/nginx.conf for local verification:
 * same security headers (parsed from deploy/security-headers.conf), /healthz,
 * immutable caching for /assets/, no-cache + SPA fallback for everything else.
 *
 * Usage: node scripts/serve-static.mjs <distDir> [port=8080]
 */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));

/** Parses `add_header Name "value" always;` lines from the nginx snippet. */
export function loadSecurityHeaders(file = path.join(here, '..', 'deploy', 'security-headers.conf')) {
  const headers = {};
  for (const m of fs.readFileSync(file, 'utf8').matchAll(/^\s*add_header\s+([\w-]+)\s+"([^"]*)"/gm)) headers[m[1]] = m[2];
  return headers;
}

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
  '.ico': 'image/x-icon', '.png': 'image/png', '.svg': 'image/svg+xml', '.txt': 'text/plain' };

/**
 * Maps a URL path to a file like nginx `try_files`: assets must exist (else 404),
 * anything else falls back to index.html. Returns { status, file? }.
 */
function resolveFile(rootAbs, pathname) {
  const file = path.resolve(rootAbs, '.' + decodeURIComponent(pathname));
  if (!file.startsWith(rootAbs)) return { status: 403 }; // path traversal guard
  const exists = fs.existsSync(file) && fs.statSync(file).isFile();
  if (exists) return { status: 200, file };
  if (pathname.startsWith('/assets/')) return { status: 404 };
  return { status: 200, file: path.join(rootAbs, 'index.html') }; // SPA fallback
}

export function createServer(root) {
  const security = loadSecurityHeaders();
  const rootAbs = path.resolve(root);
  return http.createServer((req, res) => {
    const url = new URL(req.url, 'http://localhost');
    for (const [k, v] of Object.entries(security)) res.setHeader(k, v);
    if (url.pathname === '/healthz') return res.writeHead(200, { 'Content-Type': 'text/plain' }).end('ok\n');

    const { status, file } = resolveFile(rootAbs, url.pathname);
    if (!file) return res.writeHead(status).end();
    const isAsset = url.pathname.startsWith('/assets/');
    res.setHeader('Cache-Control', isAsset ? 'public, max-age=31536000, immutable' : 'no-cache');
    res.setHeader('Content-Type', TYPES[path.extname(file)] ?? 'application/octet-stream');
    fs.createReadStream(file).pipe(res);
  });
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [, , dir = 'dist', port = '8080'] = process.argv;
  createServer(dir).listen(Number(port), '127.0.0.1', () => console.log(`serving ${dir} on http://127.0.0.1:${port}`));
}
