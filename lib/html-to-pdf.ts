import { chromium } from 'playwright';

type DocumentLayout = { top: number; right: number; bottom: number; left: number; header: string; footer: string };

// Decodes the layout metadata saved by the rich text template editor.
function readDocumentLayout(html: string): DocumentLayout {
  const defaults: DocumentLayout = { top: 96, right: 96, bottom: 96, left: 96, header: '', footer: '' };
  const encoded = html.match(/data-document-layout=["']([^"']*)["']/i)?.[1];
  if (!encoded) return defaults;
  try {
    const metadata = JSON.parse(encoded.replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&'));
    return {
      top: Number(metadata.top) || defaults.top,
      right: Number(metadata.right) || defaults.right,
      bottom: Number(metadata.bottom) || defaults.bottom,
      left: Number(metadata.left) || defaults.left,
      header: typeof metadata.header === 'string' ? metadata.header : '',
      footer: typeof metadata.footer === 'string' ? metadata.footer : '',
    };
  } catch {
    return defaults;
  }
}

// Escapes page furniture before inserting it into Chromium's print templates.
function escapeHtml(value: string) {
  const entities: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  return value.replace(/[&<>"']/g, (character) => entities[character] ?? character);
}

// Builds a browser document around the saved rich text HTML and bundled font.
async function buildPrintDocument(html: string, watermark: boolean) {
  const layout = readDocumentLayout(html);
  const content = html.replace(/<div[^>]*data-document-layout[^>]*>[\s\S]*?<\/div>/i, '');
  const documentHtml = `<!doctype html>
    <html><head><meta charset="utf-8"><style>
      @import url('https://fonts.googleapis.com/css2?family=Noto+Sans+Devanagari:wght@400;700&display=swap');
      @page { size: A4; }
      html, body { margin: 0; padding: 0; }
      body { color: #111; font-family: 'Noto Sans Devanagari', 'Noto Serif', serif; font-size: 17px; line-height: 1.75; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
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
export async function renderHtmlToPdf(html: string, options: { watermark?: boolean } = {}) {
  const { documentHtml, layout } = await buildPrintDocument(html, options.watermark === true);
  const browser = await chromium.launch({ headless: true, args: ['--no-sandbox', '--disable-setuid-sandbox'] });
  try {
    const page = await browser.newPage();
    await page.setContent(documentHtml, { waitUntil: 'networkidle' });
      await page.evaluate(() => document.fonts.ready.then(() => true));
    return await page.pdf({
      format: 'A4',
      printBackground: true,
      preferCSSPageSize: true,
      displayHeaderFooter: Boolean(layout.header || layout.footer),
      margin: {
        top: `${layout.top}px`, right: `${layout.right}px`,
        bottom: `${layout.bottom}px`, left: `${layout.left}px`,
      },
      headerTemplate: `<div style="font-family:serif;font-size:9px;width:100%;padding:0 ${layout.right}px 0 ${layout.left}px;color:#555">${escapeHtml(layout.header)}</div>`,
      footerTemplate: `<div style="font-family:serif;font-size:9px;width:100%;padding:0 ${layout.right}px 0 ${layout.left}px;color:#555">${escapeHtml(layout.footer)}</div>`,
    });
  } finally {
    await browser.close();
  }
}
