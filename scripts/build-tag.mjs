#!/usr/bin/env node
/**
 * Rebuilds the deployable artifact of an existing release tag in an isolated git worktree
 * (used to obtain rollback targets that predate the release script).
 *
 *   node scripts/build-tag.mjs <tag>   ->  release/<tag>/trello-boards-<tag>.tar.gz (+ .sha256)
 */
import { execSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const tag = process.argv[2];
if (!tag) { console.error('usage: node scripts/build-tag.mjs <tag>'); process.exit(2); }
const run = (cmd, cwd) => execSync(cmd, { cwd, stdio: 'inherit', shell: true });

const tree = path.resolve('.cache', 'build', tag);
if (fs.existsSync(tree)) run(`git worktree remove --force "${tree}"`);
run(`git worktree add --detach "${tree}" ${tag}`);
try {
  run('npm ci --no-fund --no-audit', tree);
  run('npm run build', tree);
  const outDir = path.resolve('release', tag);
  fs.mkdirSync(outDir, { recursive: true });
  const archive = `trello-boards-${tag}.tar.gz`;
  // relative paths: GNU tar would read "C:\\..." as a remote host
  const rel = (p) => path.relative(process.cwd(), p);
  run(`tar -czf "${rel(path.join(outDir, archive))}" -C "${rel(path.join(tree, 'dist'))}" .`);
  const sha = crypto.createHash('sha256').update(fs.readFileSync(path.join(outDir, archive))).digest('hex');
  fs.writeFileSync(path.join(outDir, `${archive}.sha256`), `${sha}  ${archive}\n`);
  console.log(`built ${tag}: ${sha}`);
} finally {
  run(`git worktree remove --force "${tree}"`);
}
