#!/usr/bin/env node
/**
 * Local release: the equivalent of .github/workflows/release.yml.
 *
 *   node scripts/release-local.mjs <X.Y.Z>
 *
 * 1. Preconditions: on `main`, clean working tree, tag vX.Y.Z does not exist.
 * 2. Bump package.json/package-lock.json and commit `chore(release): vX.Y.Z`.
 * 3. Run the full local CI (scripts/ci-local.mjs). Abort if it fails.
 * 4. Package dist/ as release/vX.Y.Z/trello-boards-vX.Y.Z.tar.gz with a SHA-256 checksum.
 * 5. Generate release notes from commits since the previous tag.
 * 6. Commit the evidence (CI logs, notes, checksum, manifest) and create the annotated tag.
 */
import { execSync, spawnSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const version = process.argv[2];
const die = (msg) => { console.error(`release aborted: ${msg}`); process.exit(1); };
const git = (args) => execSync(`git ${args}`, { encoding: 'utf8' }).trim();

if (!/^\d+\.\d+\.\d+$/.test(version ?? '')) die('usage: node scripts/release-local.mjs <X.Y.Z>');
const tag = `v${version}`;
if (git('rev-parse --abbrev-ref HEAD') !== 'main') die('releases are cut from main only');
if (git('status --porcelain')) die('working tree is not clean');
if (git(`tag --list ${tag}`)) die(`tag ${tag} already exists`);
const previous = git('describe --tags --abbrev=0');

// 2. version bump
execSync(`npm version ${version} --no-git-tag-version`, { stdio: 'inherit', shell: true });
git(`commit -q -am "chore(release): ${tag}"`);

// 3. quality gate
const evidence = path.join('docs', 'evidence', 'release', tag);
const ci = spawnSync(process.execPath, ['scripts/ci-local.mjs', '--out', path.join(evidence, 'ci'), '--label', `release ${tag}`], { stdio: 'inherit' });
if (ci.status !== 0) die(`CI failed. The version-bump commit was kept; fix the problem, or undo it with: git reset --hard HEAD~1`);

// 4. package
const outDir = path.join('release', tag);
fs.mkdirSync(outDir, { recursive: true });
const archive = `trello-boards-${tag}.tar.gz`;
execSync(`tar -czf "${path.join(outDir, archive)}" -C dist .`, { stdio: 'inherit', shell: true });
const sha256 = crypto.createHash('sha256').update(fs.readFileSync(path.join(outDir, archive))).digest('hex');
const checksumLine = `${sha256}  ${archive}\n`;
fs.writeFileSync(path.join(outDir, `${archive}.sha256`), checksumLine);

// 5. release notes
const commits = git(`log --no-merges --pretty=format:"- %s (%h)" ${previous}..HEAD`);
const notes = [
  `# ${tag}`, '',
  `Released ${new Date().toISOString().slice(0, 16).replace('T', ' ')} UTC · previous release ${previous}`, '',
  '## Changes', '', commits, '',
  '## Artifact', '', `- \`${archive}\` (static site, serve with any web server or the Docker image)`,
  `- SHA-256: \`${sha256}\``, '',
  '## Rollback', '', `Redeploy the artifact of ${previous}; see docs/rollback-plan.md.`, '',
].join('\n');
fs.writeFileSync(path.join(outDir, 'RELEASE_NOTES.md'), notes);

// 6. evidence + tag
fs.mkdirSync(evidence, { recursive: true });
fs.copyFileSync(path.join(outDir, 'RELEASE_NOTES.md'), path.join(evidence, 'RELEASE_NOTES.md'));
fs.writeFileSync(path.join(evidence, `${archive}.sha256`), checksumLine);
const files = fs.readdirSync('dist', { recursive: true }).filter((f) => fs.statSync(path.join('dist', f)).isFile());
fs.writeFileSync(path.join(evidence, 'manifest.json'), JSON.stringify({
  tag, previous, commit: git('rev-parse HEAD'), archive, sha256,
  bytes: fs.statSync(path.join(outDir, archive)).size, node: process.version, files: files.map((f) => f.replace(/\\/g, '/')).sort(),
}, null, 2));
git(`add "${evidence}"`);
git(`commit -q -m "docs(release): evidence for ${tag}"`);
fs.writeFileSync(path.join(outDir, '.tagmsg'), notes);
git(`tag -a ${tag} -F "${path.join(outDir, '.tagmsg')}"`);
console.log(`\nreleased ${tag}: ${path.join(outDir, archive)}\nsha256 ${sha256}`);
