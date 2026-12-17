# Report builder

Builds the technical report PDF from the Markdown chapters in `docs/`.

```powershell
cd tools/report
npm ci
node build-report.mjs
```

Output, in `docs/report/`:

- `technical-report.pdf`: A4, numbered chapters, table of contents, PDF outline, page numbers.
- `technical-report.html`, `report.css` and `mermaid.min.js`: the same report as a web page.

How it works: `marked` turns each chapter into HTML. The builder renumbers headings in report order,
turns links between docs into chapter and section references, and adds the front matter
(`front-matter.md`). Mermaid draws the diagrams in the browser, and `puppeteer-core` prints the page to
PDF with a locally installed Edge or Chrome (set `CHROME_PATH` to choose one). The chapter order is set in
`build-report.mjs`.

## Dependencies and `npm audit`

This tool is separate from the application: it has its own `package.json` and is never part of the
app's build or bundle. `npm audit` reports advisories in these dependencies:

- puppeteer's browser-download and proxy code: `extract-zip`, `basic-ftp`, `proxy-agent`, and `zod`
  through `chromium-bidi`;
- `katex`, through `mermaid`.

None of that code runs here. The builder starts a local Edge with an explicit `executablePath`, never
downloads a browser, uses no proxy, and renders only Markdown from this repository, with no maths.
The application's own audit gate (`npm run ci:local`, stage 6) is unaffected and passes with zero
advisories.
