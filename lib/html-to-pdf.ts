import { access, readdir } from 'node:fs/promises';
import path from 'node:path';

type PageSetup = { size: string; orientation: 'portrait' | 'landscape'; width?: number; height?: number; margins: { top: number; right: number; bottom: number; left: number }; header: string; footer: string };
type DocumentLayout = PageSetup;
const paperSizes: Record<string, { width: number; height: number }> = { A4: { width: 794, height: 1123 }, A3: { width: 1123, height: 1587 }, Letter: { width: 816, height: 1056 }, Legal: { width: 816, height: 1344 } };

// Decodes the layout metadata saved by the rich text template editor.
function readDocumentLayout(html: string, savedSetup?: unknown): DocumentLayout {
  const defaults: DocumentLayout = { size: 'A4', orientation: 'portrait', margins: { top: 0, right: 0, bottom: 0, left: 0 }, header: '', footer: '' };
  const encoded = html.match(/data-document-layout=["']([^"']*)["']/i)?.[1];
  let stored: Record<string, unknown> = {};
  try {
    if (encoded) stored = JSON.parse(encoded.replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&'));
  } catch {}
  const setup = savedSetup && typeof savedSetup === 'object' ? savedSetup as Record<string, unknown> : {};
  const size = typeof setup.size === 'string' ? setup.size : typeof stored.size === 'string' ? stored.size : 'A4';
  const storedMargins = stored.margins && typeof stored.margins === 'object'
    ? stored.margins as Partial<PageSetup['margins']>
    : { top: stored.top, right: stored.right, bottom: stored.bottom, left: stored.left };
  const setupMargins = setup.margins && typeof setup.margins === 'object' ? setup.margins as Partial<PageSetup['margins']> : {};
  const margins = storedMargins ?? setupMargins;
  const marginValue = (side: keyof PageSetup['margins']) => {
    const value = margins[side] ?? setupMargins[side] ?? 0;
    return Number.isFinite(Number(value)) ? Number(value) : 0;
  };
  return {
    size: paperSizes[size] || (Number(setup.width ?? stored.width) > 0 && Number(setup.height ?? stored.height) > 0) ? size : 'A4',
    orientation: (setup.orientation ?? stored.orientation) === 'landscape' ? 'landscape' : 'portrait',
    margins: { top: marginValue('top'), right: marginValue('right'), bottom: marginValue('bottom'), left: marginValue('left') },
    header: typeof (stored.header ?? setup.header) === 'string' ? String(stored.header ?? setup.header) : '',
    footer: typeof (stored.footer ?? setup.footer) === 'string' ? String(stored.footer ?? setup.footer) : '',
  };
}

// Escapes page furniture before inserting it into Chromium's print templates.
function escapeHtml(value: string) {
  const entities: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  return value.replace(/[&<>"']/g, (character) => entities[character] ?? character);
}

// Builds a browser document around the saved rich text HTML and bundled font.
async function buildPrintDocument(html: string, watermark: boolean, pageSetup?: unknown) {
  const layout = readDocumentLayout(html, pageSetup);
  const rawContent = html.replace(/<div[^>]*data-document-layout[^>]*>[\s\S]*?<\/div>/i, '');
  const content = /data-editor-page=["']true["']/i.test(rawContent)
    ? rawContent.replace(/<section data-editor-page=["']true["']>/g, '<section class="pdf-page">')
    : `<section class="pdf-page">${rawContent}</section>`;
  const documentHtml = `<!doctype html>
    <html><head><meta charset="utf-8"><style>
      @import url('https://fonts.googleapis.com/css2?family=Noto+Sans+Devanagari:wght@400;700&display=swap');
      @page { size: ${layout.width && layout.height ? `${layout.width}px ${layout.height}px` : `${layout.size} ${layout.orientation}`}; margin: 0; }
      html, body { margin: 0; padding: 0; }
      body { color: #111; font-family: 'Noto Sans Devanagari', 'Noto Serif', serif; font-size: 12pt; line-height: 1.15; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
      .print-content { box-sizing: border-box; margin: 0; padding: 0; }
      ${watermark ? `body::before { content: "${escapeHtml('COPY')}"; position: fixed; z-index: 2; top: 42%; left: 0; width: 100%; color: rgba(90, 90, 90, 0.18); font-family: Arial, sans-serif; font-size: 84px; font-weight: 700; letter-spacing: 0.12em; text-align: center; transform: rotate(-35deg); pointer-events: none; } .print-content { position: relative; z-index: 1; }` : ''}
      p { margin: 0 0 8pt; }
      h1 { font-size: 20pt; font-weight: 700; margin: 15pt 0; }
      h2 { font-size: 16pt; font-weight: 600; margin: 12pt 0; }
      h3 { font-size: 14pt; font-weight: 600; margin: 9pt 0; }
      blockquote { border-left: 2px solid #777a25; margin: 1em 0; padding-left: 1em; }
      table { border-collapse: collapse; margin: 1.25em 0; width: 100%; }
      th, td { border: 1px solid #777; padding: 0.5em; }
      ul, ol { padding-left: 1.5em; }
      [data-template-condition] { background: #f7f8ee; border-left: 2px solid #777a25; margin: 1em 0; padding: 0.5em 1em; }
      tr, img, table { break-inside: avoid; }
      .pdf-page { box-sizing: border-box; width: 100%; min-height: 100vh; padding: ${layout.margins.top * 25.4 / 96}mm ${layout.margins.right * 25.4 / 96}mm ${layout.margins.bottom * 25.4 / 96}mm ${layout.margins.left * 25.4 / 96}mm; break-after: page; page-break-after: always; }
      .pdf-page:last-child { break-after: auto; page-break-after: auto; }
    </style></head><body><main class="print-content">${content}</main></body></html>`;
  return { documentHtml, layout };
}

// Converts the template's HTML to a PDF using Chromium's browser print renderer.
export async function renderHtmlToPdf(html: string, options: { watermark?: boolean; pageSetup?: unknown } = {}) {
  const { documentHtml, layout } = await buildPrintDocument(html, options.watermark === true, options.pageSetup);
  const packagedBrowsersPath = path.join(process.cwd(), 'node_modules', 'playwright-core', '.local-browsers');
  const hasPackagedBrowser = await hasInstalledBrowser(packagedBrowsersPath);
  if (!process.env.PLAYWRIGHT_BROWSERS_PATH && hasPackagedBrowser) {
    process.env.PLAYWRIGHT_BROWSERS_PATH = '0';
  } else if (process.env.PLAYWRIGHT_BROWSERS_PATH === '0' && !hasPackagedBrowser) {
    delete process.env.PLAYWRIGHT_BROWSERS_PATH;
  }
  const { chromium } = await import('playwright');
  const browser = await chromium.launch({ headless: true, args: ['--no-sandbox', '--disable-setuid-sandbox'] });
  try {
    const page = await browser.newPage();
    await page.setContent(documentHtml, { waitUntil: 'domcontentloaded', timeout: 30_000 });
    await page.evaluate(() => Promise.race([document.fonts.ready, new Promise((resolve) => setTimeout(resolve, 5_000))]));
    return await page.pdf({
      printBackground: true,
      preferCSSPageSize: true,
      displayHeaderFooter: Boolean(layout.header || layout.footer),
      margin: {
        top: layout.header ? `${layout.margins.top}px` : '0', right: '0',
        bottom: layout.footer ? `${layout.margins.bottom}px` : '0', left: '0',
      },
      headerTemplate: `<div style="font-family:serif;font-size:9px;width:100%;padding:0 ${layout.margins.right}px 0 ${layout.margins.left}px;color:#555">${escapeHtml(layout.header)}</div>`,
      footerTemplate: `<div style="font-family:serif;font-size:9px;width:100%;padding:0 ${layout.margins.right}px 0 ${layout.margins.left}px;color:#555">${escapeHtml(layout.footer)}</div>`,
    });
  } finally {
    await browser.close();
  }
}

// Detect whether the production build contains Playwright's browser package before selecting its local path.
async function hasInstalledBrowser(directory: string): Promise<boolean> {
  try {
    const entries = await readdir(directory, { withFileTypes: true });
    for (const entry of entries) {
      const entryPath = path.join(directory, entry.name);
      if (entry.isDirectory()) {
        if (await hasInstalledBrowser(entryPath)) return true;
      } else if (entry.name === 'chrome' || entry.name === 'chrome-headless-shell' || entry.name === 'Google Chrome for Testing') {
        await access(entryPath);
        return true;
      }
    }
    return false;
  } catch {
    return false;
  }
}
