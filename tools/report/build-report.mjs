#!/usr/bin/env node
/**
 * Builds the technical report PDF from the Markdown documentation, so that the report and the
 * repository docs never disagree.
 *
 *   cd tools/report && npm ci && node build-report.mjs
 *   -> docs/report/technical-report.html and docs/report/technical-report.pdf
 *
 * Uses the locally installed Microsoft Edge or Google Chrome (no browser download).
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { execSync } from 'node:child_process';
import { Marked } from 'marked';
import puppeteer from 'puppeteer-core';

const here = path.dirname(fileURLToPath(import.meta.url));
const repo = path.resolve(here, '..', '..');
const docs = path.join(repo, 'docs');
const outDir = path.join(docs, 'report');
const read = (p) => fs.readFileSync(path.join(docs, p), 'utf8');
const pkg = JSON.parse(fs.readFileSync(path.join(repo, 'package.json'), 'utf8'));

const META = {
  title: 'Integrated Reengineering of a Legacy React Kanban Application',
  subtitle: 'From an untested Create React App prototype to a tested, versioned and releasable product',
  course: 'SFT7303 Software Development Management and Reengineering',
  topic: 'Final project, topic 15: Integrated reengineering (also topics 2, 7, 10 and 14)',
  author: 'Nariman Ten',
  group: 'SE-261M',
  version: `v${pkg.version}`,
  commit: execSync('git rev-parse --short HEAD', { cwd: repo, encoding: 'utf8' }).trim(),
  date: new Date().toLocaleDateString('en-CA'), // local date, YYYY-MM-DD
};

// ---------- Markdown assembly ----------

/** Shift heading levels by `by` (positive = demote), outside fenced code blocks. */
function shiftHeadings(md, by) {
  let fence = false;
  return md.split('\n').map((line) => {
    if (/^```/.test(line)) fence = !fence;
    if (fence) return line;
    const m = /^(#{1,6}) (.*)$/.exec(line);
    return m ? `${'#'.repeat(Math.min(6, m[1].length + by))} ${m[2]}` : line;
  }).join('\n');
}

/** Remove the author's own numbering ("1.", "2.3") so the build can number consistently. */
const stripNumber = (text) => text.replace(/^(\d+(\.\d+)*\.?)\s+/, '');

const chapters = [
  { title: 'Problem definition', md: read('01-problem-definition.md') },
  { title: 'Current-state analysis (reverse engineering)', md: read('02-current-state-analysis.md') },
  { title: 'Project governance plan', md: read('03-governance-plan.md') },
  { title: 'Modernization strategy', md: read('04-modernization-strategy.md') },
  { title: 'Implementation and engineering practices', md: read('06-implementation.md') },
  {
    title: 'Evaluation: validation, quality, security and rollback',
    md: [
      read('05-validation.md'),
      shiftHeadings(read('evidence/comparison.md'), 1),
      shiftHeadings(read('rollback-plan.md'), 1),
      shiftHeadings(read('evidence/rollback/README.md'), 1).replace(/^## Rollback rehearsal.*$/m, '## Rollback rehearsal record'),
    ].join('\n\n'),
  },
  { title: 'Conclusions, limitations and recommendations', md: read('07-conclusions.md') },
];
const adrs = fs.readdirSync(path.join(docs, 'adr')).filter((f) => /^\d{4}-.*\.md$/.test(f)).sort();

// ---------- Markdown -> HTML ----------

const toc = [];
/** Links between docs become chapter references in the single-document report. */
const XREF = {
  '01-problem-definition.md': 'chapter 1', '02-current-state-analysis.md': 'chapter 2',
  '03-governance-plan.md': 'chapter 3', '04-modernization-strategy.md': 'chapter 4',
  '06-implementation.md': 'chapter 5', '05-validation.md': 'chapter 6',
  'evidence/comparison.md': 'section 6.5', 'rollback-plan.md': 'section 6.6',
  'evidence/rollback/README.md': 'section 6.7', '07-conclusions.md': 'chapter 7',
};
const plain = (html) => html.replace(/<[^>]+>/g, '');
const slug = (s) => s.toLowerCase().replace(/<[^>]+>/g, '').replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '');
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** Section number for a heading: "5" for h1, "5.2" for h2, "5.2.1" for h3, none below. */
function headingNumber(depth, { prefix, sep }, counters) {
  if (depth === 1) return prefix;
  if (depth === 2) { counters[0] += 1; counters[1] = 0; return `${prefix}${sep}${counters[0]}`; }
  if (depth === 3) { counters[1] += 1; return `${prefix}${sep}${counters[0]}.${counters[1]}`; }
  return '';
}

function render(md, numbering) {
  const counters = [0, 0];
  const marked = new Marked({
    gfm: true,
    renderer: {
      heading({ tokens, depth }) {
        const parsed = stripNumber(this.parser.parseInline(tokens));
        const text = depth === 1 ? numbering.title ?? parsed : parsed;
        const num = headingNumber(depth, numbering, counters);
        const id = slug(`${num}-${text}`);
        if (depth <= 2) toc.push({ depth, num, text, id });
        const label = num ? `<span class="num">${num}${depth === 1 ? '.' : ''}</span> ` : '';
        return `<h${depth} id="${id}">${label}${text}</h${depth}>\n`;
      },
      code({ text, lang }) {
        if (lang === 'mermaid') return `<figure class="diagram"><pre class="mermaid">${esc(text)}</pre></figure>\n`;
        return `<pre class="code"><code>${esc(text)}</code></pre>\n`;
      },
      link({ href, tokens }) {
        const text = this.parser.parseInline(tokens);
        if (/^https?:/.test(href)) return `<a href="${href}">${text}</a>`;
        const target = href.split('#')[0];
        const label = XREF[target] && /\.md$/.test(plain(text)) ? XREF[target] : text;
        return `<span class="xref">${label}</span>`;
      },
      table(token) {
        const cell = (tag, c) => { const h = this.parser.parseInline(c.tokens); const nw = plain(h).length <= 9 ? ' class="nw"' : ''; return `<${tag}${nw}${c.align ? ` style="text-align:${c.align}"` : ''}>${h}</${tag}>`; };
        const head = token.header.map((c) => cell('th', c)).join('');
        const rows = token.rows.map((r) => `<tr>${r.map((c) => cell('td', c)).join('')}</tr>`).join('\n');
        const wide = token.header.length >= 6 ? ' class="wide"' : '';
        return `<div class="table"><table${wide}><thead><tr>${head}</tr></thead><tbody>${rows}</tbody></table></div>\n`;
      },
    },
  });
  return marked.parse(md);
}

const body = [];
body.push(`<section class="chapter front">${render(fs.readFileSync(path.join(here, 'front-matter.md'), 'utf8'), { prefix: '', sep: '' })}</section>`);
toc.length = 0; // the summary is not numbered and not listed in the contents
chapters.forEach((ch, i) => {
  body.push(`<section class="chapter">${render(ch.md, { prefix: String(i + 1), sep: '.', title: ch.title })}</section>`);
});
const adrMd = ['# Architecture decision records', '', 'Each decision of section 4.2 in Nygard format: context, decision, consequences.', '',
  ...adrs.map((f) => shiftHeadings(read(`adr/${f}`), 1).replace(/^### (Status|Context|Decision|Consequences|Alternatives considered)/gm, '#### $1'))].join('\n\n');
body.push(`<section class="chapter appendix">${render(adrMd, { prefix: 'A', sep: '.', title: 'Appendix: architecture decision records' })}</section>`);

const tocHtml = toc.map((t) => `<li class="d${t.depth}"><a href="#${t.id}"><span class="num">${t.num}</span>${t.text}</a></li>`).join('\n');

const cover = `
<section class="cover">
  <div class="cover-top">
    <div class="eyebrow">${META.course}</div>
    <div class="eyebrow light">${META.topic}</div>
  </div>
  <div class="cover-main">
    <div class="kind">Technical report</div>
    <h1 class="title">${META.title}</h1>
    <p class="subtitle">${META.subtitle}</p>
  </div>
  <table class="cover-meta">
    <tr><th>Author</th><td>${META.author}</td></tr>
    <tr><th>Group</th><td>${META.group}</td></tr>
    <tr><th>Release covered</th><td>${META.version} (commit ${META.commit})</td></tr>
    <tr><th>Date</th><td>${META.date}</td></tr>
  </table>
</section>`;

const html = `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8">
<title>${META.title}: ${META.author}</title>
<meta name="author" content="${META.author}">
<link rel="stylesheet" href="report.css">
</head><body>
${cover}
<nav class="toc"><h1>Contents</h1><ol>${tocHtml}</ol></nav>
${body.join('\n')}
<script src="mermaid.min.js"></script>
<script>
  mermaid.initialize({ startOnLoad: false, theme: 'neutral', securityLevel: 'strict',
    fontFamily: 'Segoe UI, Arial, sans-serif',
    flowchart: { useMaxWidth: true, htmlLabels: true, nodeSpacing: 55, rankSpacing: 60 }, gantt: { useMaxWidth: true, leftPadding: 170, fontSize: 12, sectionFontSize: 12 },
    sequence: { useMaxWidth: true, actorFontSize: 15, messageFontSize: 15, noteFontSize: 14, actorMargin: 30, boxMargin: 6 },
    quadrantChart: { chartWidth: 520, chartHeight: 420, pointLabelFontSize: 12, quadrantLabelFontSize: 14, titleFontSize: 16, xAxisLabelFontSize: 13, yAxisLabelFontSize: 13 },
    gitGraph: { useMaxWidth: true, rotateCommitLabel: true },
    themeVariables: { fontSize: '14px' } });
  mermaid.run().then(() => { document.body.dataset.ready = 'yes'; })
    .catch((e) => { document.body.dataset.ready = 'error: ' + e.message; });
</script>
</body></html>`;

fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(path.join(outDir, 'technical-report.html'), html);
fs.copyFileSync(path.join(here, 'report.css'), path.join(outDir, 'report.css'));
fs.copyFileSync(path.join(here, 'node_modules', 'mermaid', 'dist', 'mermaid.min.js'), path.join(outDir, 'mermaid.min.js'));

// ---------- HTML -> PDF ----------

const browsers = [
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/usr/bin/chromium', '/usr/bin/google-chrome',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
];
const executablePath = process.env.CHROME_PATH ?? browsers.find((p) => fs.existsSync(p));
if (!executablePath) throw new Error('No Edge/Chrome found; set CHROME_PATH');

const browser = await puppeteer.launch({ executablePath, headless: true, args: ['--allow-file-access-from-files'] });
try {
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(pathToFileURL(path.join(outDir, 'technical-report.html')).href, { waitUntil: 'load' });
  await page.waitForFunction(() => document.body.dataset.ready, { timeout: 60000 });
  const ready = await page.evaluate(() => document.body.dataset.ready);
  const failed = await page.evaluate(() => document.querySelectorAll('pre.mermaid:not([data-processed])').length);
  if (ready !== 'yes' || failed || errors.length) throw new Error(`diagram rendering failed: ${ready}; unprocessed ${failed}; ${errors.join(' | ')}`);
  const diagrams = await page.evaluate(() => document.querySelectorAll('pre.mermaid svg').length);
  await page.pdf({
    path: path.join(outDir, 'technical-report.pdf'),
    format: 'A4', printBackground: true, outline: true, tagged: true,
    margin: { top: '18mm', bottom: '18mm', left: '18mm', right: '18mm' },
    displayHeaderFooter: true,
    headerTemplate: `<div style="font:8px Segoe UI,Arial;color:#888;width:100%;padding:0 18mm;display:flex;justify-content:space-between"><span>${META.title}</span><span>${META.author} · ${META.group}</span></div>`,
    footerTemplate: '<div style="font:8px Segoe UI,Arial;color:#888;width:100%;text-align:center"><span class="pageNumber"></span> / <span class="totalPages"></span></div>',
  });
  console.log(`report: ${path.relative(repo, path.join(outDir, 'technical-report.pdf'))} (${diagrams} diagrams)`);
} finally {
  await browser.close();
}
