#!/usr/bin/env node
/**
 * Deploys a release artifact to a local "production" site directory, as a deploy job would:
 * verify the SHA-256 checksum, extract to a staging dir, then swap it in.
 *
 *   node scripts/deploy-local.mjs <tag> [siteDir=.cache/site]
 *
 * Serve the site with: node scripts/serve-static.mjs .cache/site 8090
 * Appends one line per deployment to .cache/deployments.log.
 */
import { execSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const [, , tag, site = path.join('.cache', 'site')] = process.argv;
if (!tag) { console.error('usage: node scripts/deploy-local.mjs <tag> [siteDir]'); process.exit(2); }
const t0 = performance.now();
const archive = path.join('release', tag, `trello-boards-${tag}.tar.gz`);
if (!fs.existsSync(archive)) { console.error(`no artifact for ${tag}; run release or build-tag first`); process.exit(1); }

const expected = fs.readFileSync(`${archive}.sha256`, 'utf8').split(/\s+/)[0];
const actual = crypto.createHash('sha256').update(fs.readFileSync(archive)).digest('hex');
if (expected !== actual) { console.error(`checksum mismatch for ${archive}: refusing to deploy`); process.exit(1); }

const staging = `${site}.staging`;
fs.rmSync(staging, { recursive: true, force: true });
fs.mkdirSync(staging, { recursive: true });
execSync(`tar -xzf "${archive}" -C "${staging}"`, { shell: true });
// Swap: replace the contents of the live directory (the server keeps serving the same path).
fs.mkdirSync(site, { recursive: true });
for (const f of fs.readdirSync(site)) fs.rmSync(path.join(site, f), { recursive: true, force: true });
fs.cpSync(staging, site, { recursive: true });
fs.rmSync(staging, { recursive: true, force: true });
fs.writeFileSync(path.join(site, 'VERSION'), `${tag}\n`);

const ms = Math.round(performance.now() - t0);
const line = `${new Date().toISOString()}  deployed ${tag}  sha256 ${actual.slice(0, 12)}…  ${ms} ms\n`;
fs.appendFileSync(path.join(path.dirname(site), 'deployments.log'), line);
process.stdout.write(line);
