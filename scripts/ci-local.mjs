#!/usr/bin/env node
/**
 * Local CI runner: executes the same stages as .github/workflows/ci.yml
 * (minus the container job, which needs Docker) and records evidence:
 *
 *   docs/evidence/ci/<run-id>/NN-<stage>.log   full output of each stage
 *   docs/evidence/ci/<run-id>/summary.md       result table + environment
 *
 * Usage: node scripts/ci-local.mjs [--out <dir>] [--label <text>]
 * Exit code is non-zero if any stage fails (stages that depend on a failed stage are skipped).
 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createServer, loadSecurityHeaders } from './serve-static.mjs';

const arg = (name, fallback) => {
  const i = process.argv.indexOf(name);
  return i > -1 ? process.argv[i + 1] : fallback;
};
const sh = (cmd) => spawnSync(cmd, { shell: true, encoding: 'utf8' }).stdout?.trim() ?? '';

const sha = sh('git rev-parse --short HEAD');
const branch = sh('git rev-parse --abbrev-ref HEAD');
const dirty = sh('git status --porcelain') !== '';
const startedAt = new Date().toISOString();
const stamp = startedAt.replace(/[:.]/g, '-').slice(0, 19);
const outDir = path.resolve(arg('--out', path.join('docs', 'evidence', 'ci', `${stamp}-${sha}`)));
const label = arg('--label', 'local CI run');
fs.mkdirSync(outDir, { recursive: true });

// eslint-disable-next-line no-control-regex -- intentionally strips ANSI colour codes from tool output
const strip = (s) => s.replace(/\x1b\[[0-9;]*m/g, '');

/** Runs a shell command as a stage; returns { ok, ms }. */
function command(cmd) {
  return () => {
    const r = spawnSync(cmd, { shell: true, encoding: 'utf8', env: { ...process.env, FORCE_COLOR: '0', CI: 'true' } });
    return { ok: r.status === 0, output: `$ ${cmd}\n${strip(r.stdout ?? '')}${strip(r.stderr ?? '')}\nexit code: ${r.status}\n` };
  };
}

/** Starts the static server on the build and checks what the container smoke test checks. */
async function smoke() {
  const server = createServer('dist');
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${server.address().port}`;
  const lines = [`server: ${base} (mirrors deploy/nginx.conf)`];
  const checks = [];
  const check = (name, cond) => { checks.push(cond); lines.push(`${cond ? 'PASS' : 'FAIL'}  ${name}`); };
  try {
    const health = await fetch(`${base}/healthz`);
    check('GET /healthz -> 200 "ok"', health.status === 200 && (await health.text()).trim() === 'ok');
    const index = await fetch(`${base}/`);
    const html = await index.text();
    check('GET / -> 200 text/html', index.status === 200 && /text\/html/.test(index.headers.get('content-type')));
    check('index.html references a hashed JS bundle', /\/assets\/index-[\w-]+\.js/.test(html));
    for (const [name, value] of Object.entries(loadSecurityHeaders())) check(`header ${name}`, index.headers.get(name) === value);
    check('index.html is not cached (Cache-Control: no-cache)', index.headers.get('cache-control') === 'no-cache');
    const asset = html.match(/\/assets\/index-[\w-]+\.js/)[0];
    const js = await fetch(base + asset);
    check(`GET ${asset} -> 200, immutable cache`, js.status === 200 && /immutable/.test(js.headers.get('cache-control')));
    const deep = await fetch(`${base}/some/client/route`);
    check('unknown route falls back to index.html (SPA)', deep.status === 200 && (await deep.text()) === html);
    const missing = await fetch(`${base}/assets/does-not-exist.js`);
    check('missing asset -> 404 (no fallback)', missing.status === 404);
  } catch (e) {
    check(`unexpected error: ${e.message}`, false);
  } finally {
    server.close();
  }
  return { ok: checks.every(Boolean), output: lines.join('\n') + '\n' };
}

const stages = [
  { id: 'install', name: 'Install (npm ci)', run: command('npm ci --no-fund --no-audit') },
  { id: 'lint', name: 'Lint (0 warnings, complexity, a11y)', run: command('npm run lint'), needs: ['install'] },
  { id: 'test', name: 'Test + coverage gate', run: command('npm run coverage'), needs: ['install'] },
  { id: 'build', name: 'Production build', run: command('npm run build'), needs: ['install'] },
  { id: 'budget', name: 'Bundle size budget (≤ 85 kB gzip)', run: command('node scripts/check-bundle-size.mjs dist 85'), needs: ['build'] },
  { id: 'audit', name: 'Dependency audit (fail on high/critical)', run: command('npm audit --audit-level=high'), needs: ['install'] },
  { id: 'smoke', name: 'Smoke test of built app (headers, routing, caching)', run: smoke, needs: ['build'] },
];

const results = {};
console.log(`${label}: ${branch}@${sha}${dirty ? ' (uncommitted changes)' : ''} -> ${path.relative(process.cwd(), outDir)}`);
for (const [i, s] of stages.entries()) {
  const blocked = (s.needs ?? []).filter((d) => results[d].status !== 'pass');
  const file = path.join(outDir, `${String(i + 1).padStart(2, '0')}-${s.id}.log`);
  if (blocked.length) {
    results[s.id] = { status: 'skipped', ms: 0, note: `needs ${blocked.join(', ')}` };
    fs.writeFileSync(file, `skipped: depends on failed stage(s) ${blocked.join(', ')}\n`);
  } else {
    const t0 = performance.now();
    const r = await s.run();
    const ms = Math.round(performance.now() - t0);
    results[s.id] = { status: r.ok ? 'pass' : 'fail', ms };
    fs.writeFileSync(file, r.output);
  }
  const res = results[s.id];
  console.log(`${res.status.toUpperCase().padEnd(7)} ${s.name}${res.ms ? ` (${(res.ms / 1000).toFixed(1)} s)` : ''}`);
}

const failed = Object.values(results).some((r) => r.status !== 'pass');
const icon = { pass: '✅ pass', fail: '❌ fail', skipped: '⏭ skipped' };
const summary = [
  `# CI run: ${label}`,
  '',
  `**Result: ${failed ? '❌ FAILED' : '✅ PASSED'}**`,
  '',
  '| | |', '|---|---|',
  `| Commit | \`${sha}\` on \`${branch}\`${dirty ? ' (with uncommitted changes)' : ''} |`,
  `| Started | ${startedAt} |`,
  `| Runner | ${os.type()} ${os.release()}, Node.js ${process.version}, npm ${sh('npm -v')} |`,
  `| Mirrors | \`.github/workflows/ci.yml\` jobs \`verify\` + \`security\` (container job needs Docker) |`,
  '',
  '| # | Stage | Result | Duration | Log |', '|---|---|---|---|---|',
  ...stages.map((s, i) => {
    const r = results[s.id];
    const log = `${String(i + 1).padStart(2, '0')}-${s.id}.log`;
    return `| ${i + 1} | ${s.name} | ${icon[r.status]}${r.note ? ` (${r.note})` : ''} | ${r.ms ? (r.ms / 1000).toFixed(1) + ' s' : '–'} | [${log}](${log}) |`;
  }),
  '',
].join('\n');
fs.writeFileSync(path.join(outDir, 'summary.md'), summary);
console.log(failed ? '\nCI FAILED' : '\nCI PASSED');
process.exit(failed ? 1 : 0);
