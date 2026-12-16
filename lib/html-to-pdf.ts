import { chromium } from 'playwright';

type PageSetup = { size: string; orientation: 'portrait' | 'landscape'; margins: { top: number; right: number; bottom: number; left: number }; header: string; footer: string };
type DocumentLayout = PageSetup;
const paperSizes: Record<string, { width: number; height: number }> = { A4: { width: 794, height: 1123 }, A3: { width: 1123, height: 1587 }, Letter: { width: 816, height: 1056 }, Legal: { width: 816, height: 1344 } };

// Decodes the layout metadata saved by the rich text template editor.
function readDocumentLayout(html: string, savedSetup?: unknown): DocumentLayout {
  const defaults: DocumentLayout = { size: 'A4', orientation: 'portrait', margins: { top: 96, right: 96, bottom: 96, left: 96 }, header: '', footer: '' };
  const encoded = html.match(/data-document-layout=["']([^"']*)["']/i)?.[1];
  let stored: Record<string, unknown> = {};
  try {
    if (encoded) stored = JSON.parse(encoded.replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&'));
  } catch {}
  const setup = savedSetup && typeof savedSetup === 'object' ? savedSetup as Record<string, unknown> : {};
  const size = typeof setup.size === 'string' ? setup.size : typeof stored.size === 'string' ? stored.size : 'A4';
  const margins = (setup.margins ?? stored.margins) as Partial<PageSetup['margins']> | undefined;
  return {
    size: paperSizes[size] ? size : 'A4',
    orientation: (setup.orientation ?? stored.orientation) === 'landscape' ? 'landscape' : 'portrait',
    margins: { top: Number(margins?.top) || 96, right: Number(margins?.right) || 96, bottom: Number(margins?.bottom) || 96, left: Number(margins?.left) || 96 },
    header: typeof (setup.header ?? stored.header) === 'string' ? String(setup.header ?? stored.header) : '',
    footer: typeof (setup.footer ?? stored.footer) === 'string' ? String(setup.footer ?? stored.footer) : '',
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
  const content = html.replace(/<div[^>]*data-document-layout[^>]*>[\s\S]*?<\/div>/i, '');
  const documentHtml = `<!doctype html>
    <html><head><meta charset="utf-8"><style>
      @import url('https://fonts.googleapis.com/css2?family=Noto+Sans+Devanagari:wght@400;700&display=swap');
      @page { size: ${layout.size} ${layout.orientation}; margin: 0; }
      html, body { margin: 0; padding: 0; }
      body { color: #111; font-family: 'Noto Sans Devanagari', 'Noto Serif', serif; font-size: 17px; line-height: 1.75; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
      .print-content { box-sizing: border-box; min-height: 100vh; padding: ${layout.margins.top * 25.4 / 96}mm ${layout.margins.right * 25.4 / 96}mm ${layout.margins.bottom * 25.4 / 96}mm ${layout.margins.left * 25.4 / 96}mm; }
      ${watermark ? `body::before { content: "${escapeHtml('COPY')}"; position: fixed; z-index: 2; top: 42%; left: 0; width: 100%; color: rgba(90, 90, 90, 0.18); font-family: Arial, sans-serif; font-size: 84px; font-weight: 700; letter-spacing: 0.12em; text-align: center; transform: rotate(-35deg); pointer-events: none; } .print-content { position: relative; z-index: 1; }` : ''}
      p { margin: 0.75em 0; }
      h1 { font-size: 2.25em; font-weight: 700; margin: 1.25em 0; }
      h2 { font-size: 1.5em; font-weight: 600; margin: 1em 0; }
      h3 { font-size: 1.25em; font-weight: 600; margin: 0.75em 0; }
      blockquote { border-left: 2px solid #777a25; margin: 1em 0; padding-left: 1em; }
      table { border-collapse: collapse; margin: 1.25em 0; width: 100%; }
      th, td { border: 1px solid #777; padding: 0.5em; }
      ul, ol { padding-left: 1.5em; }
      [data-template-condition] { background: #f7f8ee; border-left: 2px solid #777a25; margin: 1em 0; padding: 0.5em 1em; }
      tr, img, table { break-inside: avoid; }
    </style></head><body><main class="print-content">${content}</main></body></html>`;
  return { documentHtml, layout };
}

// Converts the template's HTML to a PDF using Chromium's browser print renderer.
export async function renderHtmlToPdf(html: string, options: { watermark?: boolean; pageSetup?: unknown } = {}) {
  const { documentHtml, layout } = await buildPrintDocument(html, options.watermark === true, options.pageSetup);
  const browser = await chromium.launch({ headless: true, args: ['--no-sandbox', '--disable-setuid-sandbox'] });
  try {
    const page = await browser.newPage();
    await page.setContent(documentHtml, { waitUntil: 'networkidle' });
      await page.evaluate(() => document.fonts.ready.then(() => true));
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
