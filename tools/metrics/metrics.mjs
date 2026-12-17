#!/usr/bin/env node
/**
 * Reproducible static-metrics collector.
 *
 * Usage:  node metrics.mjs <srcDir> <outDir> [label]
 *
 * Measures (JS/JSX only, test files excluded):
 *  - size:        files, physical LOC, source LOC (non-blank, non-comment)
 *  - complexity:  per-function cyclomatic complexity (ESLint `complexity`),
 *                 max nesting depth, function length
 *  - duplication: jscpd clone detection (min 30 tokens)
 *  - smells:      count of hand-written "rebuild columns array" sites
 *                 (`.columns.map(` / `.columns.filter(`), i.e. places that
 *                 know the board data shape (shotgun-surgery indicator)
 *
 * Tool versions are pinned in package.json so that the baseline and the
 * after-refactoring measurements are taken with identical tooling.
 */
import { Linter } from 'eslint';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const [, , srcArg, outArg, label = 'run'] = process.argv;
if (!srcArg || !outArg) {
  console.error('usage: node metrics.mjs <srcDir> <outDir> [label]');
  process.exit(2);
}
const here = path.dirname(fileURLToPath(import.meta.url));
const srcDir = path.resolve(srcArg);
const outDir = path.resolve(outArg);
fs.mkdirSync(outDir, { recursive: true });

const isTest = (f) => /\.(test|spec)\.[jt]sx?$/.test(f) || /[\\/]__tests__[\\/]/.test(f) || /setupTests/.test(f);
const walk = (d) =>
  fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(d, e.name);
    if (e.isDirectory()) return e.name === 'node_modules' ? [] : walk(p);
    return /\.(jsx?|mjs)$/.test(e.name) && !isTest(p) ? [p] : [];
  });
const files = walk(srcDir).sort();

const linter = new Linter({ cwd: srcDir });
const config = {
  files: ['**/*.js', '**/*.jsx', '**/*.mjs'],
  languageOptions: {
    ecmaVersion: 2022,
    sourceType: 'module',
    parserOptions: { ecmaFeatures: { jsx: true } },
  },
  rules: {
    complexity: ['warn', 0],
    'max-depth': ['warn', 0],
    'max-lines-per-function': ['warn', { max: 0, skipBlankLines: true, skipComments: true }],
  },
};

/** Source lines: non-blank lines that are not entirely comments. */
const countSloc = (lines) => {
  let inBlock = false;
  let sloc = 0;
  for (const raw of lines) {
    const l = raw.trim();
    if (inBlock) inBlock = !l.includes('*/');
    else if (l.startsWith('/*')) inBlock = !l.includes('*/');
    else if (l && !l.startsWith('//')) sloc++;
  }
  return sloc;
};

const perFile = [];
const functions = [];
let maxDepth = 0;
let smellSites = 0;
for (const f of files) {
  const code = fs.readFileSync(f, 'utf8');
  const rel = path.relative(srcDir, f).replace(/\\/g, '/');
  const lines = code.split(/\r?\n/);
  const sloc = countSloc(lines);
  const msgs = linter.verify(code, config, { filename: f });
  const fatal = msgs.find((m) => m.fatal || (m.ruleId === null && m.severity === 1));
  if (fatal) throw new Error(`${rel}: ${fatal.message}`);
  const fnLen = {};
  for (const m of msgs) {
    if (m.ruleId === 'complexity') {
      const n = Number(m.message.match(/complexity of (\d+)/)[1]);
      const name = m.message.split(' has a complexity')[0];
      functions.push({ file: rel, line: m.line, name, complexity: n });
    } else if (m.ruleId === 'max-depth') {
      maxDepth = Math.max(maxDepth, Number(m.message.match(/\((\d+)\)/)[1]));
    } else if (m.ruleId === 'max-lines-per-function') {
      fnLen[m.line] = Number(m.message.match(/\((\d+)\)/)[1]);
    }
  }
  for (const fn of functions.filter((x) => x.file === rel)) fn.length = fnLen[fn.line] ?? null;
  const sites = (code.match(/\.columns\.(map|filter)\(/g) || []).length;
  smellSites += sites;
  perFile.push({ file: rel, loc: lines.length, sloc, columnRebuildSites: sites });
}

// Duplication via jscpd CLI (pinned local binary)
const jscpdOut = path.join(outDir, 'jscpd');
const jscpdBin = path.join(here, 'node_modules', 'jscpd', 'bin', 'jscpd');
execFileSync(process.execPath, [jscpdBin, srcDir.replace(/\\/g, '/'), '--min-tokens', '30', '--format', 'javascript,jsx',
  '--ignore', '**/*.test.*,**/__tests__/**,**/setupTests.*', '--reporters', 'json', '--output', jscpdOut],
  { stdio: ['ignore', 'ignore', 'inherit'] });
const dup = JSON.parse(fs.readFileSync(path.join(jscpdOut, 'jscpd-report.json'), 'utf8')).statistics.total;

const cc = functions.map((f) => f.complexity);
const len = functions.map((f) => f.length).filter((x) => x != null);
const sum = (a) => a.reduce((x, y) => x + y, 0);
const result = {
  label,
  measuredAt: new Date().toISOString(),
  srcDir: path.basename(srcDir),
  size: { files: files.length, loc: sum(perFile.map((p) => p.loc)), sloc: sum(perFile.map((p) => p.sloc)) },
  complexity: {
    functions: functions.length,
    avgCyclomatic: +(sum(cc) / (cc.length || 1)).toFixed(2),
    maxCyclomatic: Math.max(0, ...cc),
    functionsOver5: cc.filter((c) => c > 5).length,
    maxNestingDepth: maxDepth,
    maxFunctionLength: Math.max(0, ...len),
    avgFunctionLength: +(sum(len) / (len.length || 1)).toFixed(1),
  },
  duplication: { clones: dup.clones, duplicatedLines: dup.duplicatedLines, percentage: +dup.percentage.toFixed(2) },
  smells: { columnRebuildSites: smellSites },
  perFile,
  topFunctions: [...functions].sort((a, b) => b.complexity - a.complexity).slice(0, 10),
};
fs.writeFileSync(path.join(outDir, 'metrics.json'), JSON.stringify(result, null, 2));

const md = [
  `# Static metrics — ${label}`,
  '',
  `Measured ${result.measuredAt} on \`${result.srcDir}/\` (tests excluded) with tools/metrics (ESLint 9.39.1, jscpd 4.0.5).`,
  '',
  '| Metric | Value |', '|---|---|',
  `| Source files | ${result.size.files} |`,
  `| Physical LOC / source LOC | ${result.size.loc} / ${result.size.sloc} |`,
  `| Functions | ${result.complexity.functions} |`,
  `| Avg / max cyclomatic complexity | ${result.complexity.avgCyclomatic} / ${result.complexity.maxCyclomatic} |`,
  `| Functions with complexity > 5 | ${result.complexity.functionsOver5} |`,
  `| Max nesting depth | ${result.complexity.maxNestingDepth} |`,
  `| Avg / max function length (lines) | ${result.complexity.avgFunctionLength} / ${result.complexity.maxFunctionLength} |`,
  `| Duplicated lines (clones) | ${result.duplication.duplicatedLines} (${result.duplication.clones}) — ${result.duplication.percentage}% |`,
  `| "Rebuild columns" sites (shotgun surgery) | ${result.smells.columnRebuildSites} |`,
  '',
  '## Per file', '', '| File | LOC | SLOC | Rebuild sites |', '|---|---|---|---|',
  ...perFile.map((p) => `| ${p.file} | ${p.loc} | ${p.sloc} | ${p.columnRebuildSites} |`),
  '', '## Most complex functions', '', '| Function | File:line | CC | Length |', '|---|---|---|---|',
  ...result.topFunctions.map((f) => `| ${f.name} | ${f.file}:${f.line} | ${f.complexity} | ${f.length ?? ''} |`),
  '',
].join('\n');
fs.writeFileSync(path.join(outDir, 'metrics.md'), md);
console.log(md);
