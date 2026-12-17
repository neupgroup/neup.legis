'use client';

// Objective: provide the requested Google Docs-style NeupLegis template editor with no app sidebars or separate edit/preview/save controls; keep the template title and autosave status in the header, and provide a scrollable stack of pages matching the configured page setup, with continuous content flowing onto following pages, selectable text styles and sizes, rich-text formatting, reusable field insertion, tables, horizontal separators, and conditional sections.
import * as React from 'react';
import { AlignCenter, AlignLeft, AlignRight, Bold, Italic, List, ListOrdered, Minus, Quote, Redo2, Table2, Underline, Undo2, Settings2 } from 'lucide-react';
import { Button } from '@neup/components/ui/button';

type PageSetup = { size: string; orientation: 'portrait' | 'landscape'; width?: number; height?: number; margins?: { top: number; right: number; bottom: number; left: number }; header?: string; footer?: string };
type RichEditorProps = { value: string; onChange: (value: string) => void; pageSetup: PageSetup; onPageSetupChange: (setup: PageSetup) => void };
type PageLayout = { top: number; right: number; bottom: number; left: number; header: string; footer: string };
const defaultLayout: PageLayout = { top: 24, right: 24, bottom: 24, left: 24, header: '', footer: '' };
const allowedTags = new Set(['P', 'DIV', 'BR', 'HR', 'H1', 'H2', 'H3', 'H4', 'BLOCKQUOTE', 'STRONG', 'B', 'EM', 'I', 'U', 'FONT', 'UL', 'OL', 'LI', 'SPAN', 'A', 'TABLE', 'THEAD', 'TBODY', 'TR', 'TH', 'TD']);

// Reads editor-only layout metadata from the persisted document HTML.
function readDocumentValue(value: string) {
    const parsed = new DOMParser().parseFromString(value, 'text/html');
    const metadata = parsed.body.querySelector<HTMLElement>('[data-document-layout]');
    let layout = defaultLayout;
    if (metadata) {
        try { layout = { ...defaultLayout, ...JSON.parse(metadata.dataset.documentLayout ?? '{}') }; } catch { layout = defaultLayout; }
        metadata.remove();
    }
    return { html: parsed.body.innerHTML, layout };
}

// Removes unsafe markup while retaining common document formatting.
export function sanitizeTemplateHtml(value: string) {
    const parsed = new DOMParser().parseFromString(value, 'text/html');
    const cleanNode = (node: Node): Node | null => {
        if (node.nodeType === Node.TEXT_NODE) return document.createTextNode(node.textContent ?? '');
        if (!(node instanceof HTMLElement)) return null;
        if (!allowedTags.has(node.tagName)) {
            const fragment = document.createDocumentFragment();
            node.childNodes.forEach((child) => { const cleaned = cleanNode(child); if (cleaned) fragment.appendChild(cleaned); });
            return fragment;
        }
        const element = document.createElement(node.tagName.toLowerCase());
        if (node.tagName === 'FONT') {
            const size = node.getAttribute('size');
            if (size && /^[1-7]$/.test(size)) element.setAttribute('size', size);
        }
        if (node.tagName === 'SPAN' && node.hasAttribute('style')) {
            const style = node.getAttribute('style') ?? '';
            const safeStyle = style.split(';').map((declaration) => declaration.trim()).filter((declaration) => /^(font-size|letter-spacing|line-height|color|background-color|text-align|font-weight|font-style|text-decoration)\s*:\s*[#\w.,()%\s-]+$/i.test(declaration)).join('; ');
            if (safeStyle) element.setAttribute('style', safeStyle);
        }
        if (node.tagName === 'TABLE') element.setAttribute('class', 'template-table');
        if (node.tagName === 'TH' || node.tagName === 'TD') element.setAttribute('class', 'template-cell');
        if (node.hasAttribute('data-template-condition')) {
            element.setAttribute('data-template-condition', (node.getAttribute('data-template-condition') ?? '').replace(/[^a-zA-Z0-9_-]/g, ''));
            element.classList.add('template-condition');
        }
        if (node.hasAttribute('data-condition-marker')) element.setAttribute('data-condition-marker', node.getAttribute('data-condition-marker') === 'start' ? 'start' : 'end');
        if (node.tagName === 'A' && /^(https?:|mailto:)/i.test(node.getAttribute('href') ?? '')) element.setAttribute('href', node.getAttribute('href') ?? '');
        node.childNodes.forEach((child) => { const cleaned = cleanNode(child); if (cleaned) element.appendChild(cleaned); });
        return element;
    };
    const output = document.createElement('div');
    parsed.body.childNodes.forEach((node) => { const cleaned = cleanNode(node); if (cleaned) output.appendChild(cleaned); });
    return output.innerHTML;
}

// Applies a formatting command while preserving the document selection.
function applyEditorCommand(command: string, value?: string) { document.execCommand(command, false, value); }

// Applies a paragraph style to the current document selection.
function applyParagraphStyle(tag: 'P' | 'H1' | 'H2' | 'H3' | 'BLOCKQUOTE') { applyEditorCommand('formatBlock', tag); }

// Applies font sizes as typographic points for consistent print sizing.
function applyFontSize(points: number) {
    const selection = window.getSelection();
    if (!selection?.rangeCount) return;
    const range = selection.getRangeAt(0);
    const span = document.createElement('span');
    span.style.fontSize = `${points}pt`;
    if (range.collapsed) {
        span.appendChild(document.createTextNode('\u200b'));
        range.insertNode(span);
        range.setStart(span.firstChild!, 1);
        range.collapse(true);
    } else {
        span.appendChild(range.extractContents());
        range.insertNode(span);
        range.selectNodeContents(span);
    }
    selection.removeAllRanges();
    selection.addRange(range);
}

// Shows document formatting controls and a paper-like editable canvas.
export function DocumentRichEditor({ value, onChange, pageSetup, onPageSetupChange }: RichEditorProps) {
    const pagesRef = React.useRef<HTMLDivElement>(null);
    const savedRangeRef = React.useRef<Range | null>(null);
    const onChangeRef = React.useRef(onChange);
    const [layout, setLayout] = React.useState<PageLayout>(defaultLayout);
    onChangeRef.current = onChange;
    React.useEffect(() => {
        const pages = pagesRef.current;
        if (!pages || pages.dataset.initialized === 'true') return;
        const firstPage = pages.querySelector<HTMLElement>('[data-page-content]');
        if (firstPage) {
            const documentValue = readDocumentValue(value);
            setLayout(documentValue.layout);
            firstPage.innerHTML = sanitizeTemplateHtml(documentValue.html);
            if (firstPage.parentElement) applyPageLayout(firstPage.parentElement as HTMLElement, documentValue.layout);
        }
        pages.dataset.initialized = 'true';
        const frame = window.requestAnimationFrame(() => {
            paginateLoadedContent();
            handleInput();
        });
        return () => window.cancelAnimationFrame(frame);
    }, [value]);

    React.useEffect(() => {
        if (!pagesRef.current || pagesRef.current.dataset.initialized !== 'true') return;
        handleInput();
    }, [pageSetup]);

    // Saves page boundaries with the content so preview and PDF use the same pagination.
    function handleInput(layoutOverride = layout) {
        if (!pagesRef.current) return;
        const pages = Array.from(pagesRef.current.querySelectorAll<HTMLElement>('[data-page-content]'));
        const metadata = document.createElement('div');
        metadata.hidden = true;
        metadata.setAttribute('data-document-layout', 'true');
        metadata.dataset.documentLayout = JSON.stringify({ ...layoutOverride, size: pageSetup.size, orientation: pageSetup.orientation, width: pageSetup.width, height: pageSetup.height });
        const pageHtml = pages.map((page) => page.innerHTML).filter((html) => html.trim()).map((html) => `<section data-editor-page="true">${html}</section>`).join('');
        onChangeRef.current(`${metadata.outerHTML}${pageHtml}`);
    }

    // Opens margin settings in a separate popup window.
    function openLayoutSetup() {
        const query = new URLSearchParams({ top: String(layout.top), right: String(layout.right), bottom: String(layout.bottom), left: String(layout.left) });
        query.set('orientation', pageSetup.orientation);
        const basePath = process.env.NEXT_PUBLIC_APP_BASEPATH ?? '/legis';
        window.open(`${basePath.replace(/\/$/, '')}/layout/setup?${query}`, 'template-layout-setup', 'popup,width=480,height=560,resizable=yes,scrollbars=yes');
    }

    React.useEffect(() => {
        function receiveLayoutSetup(event: MessageEvent) {
            if (event.origin !== window.location.origin || event.data?.type !== 'template-layout-setup') return;
            const margins = event.data.layout as Partial<PageLayout>;
            if (!margins || !(['top', 'right', 'bottom', 'left'] as const).every((side) => Number.isFinite(margins[side]))) return;
            const orientation = event.data.orientation === 'landscape' ? 'landscape' : event.data.orientation === 'portrait' ? 'portrait' : pageSetup.orientation;
            if (orientation !== pageSetup.orientation) onPageSetupChange({ ...pageSetup, orientation });
            const nextLayout = { ...layout, ...margins };
            setLayout(nextLayout);
            pagesRef.current?.querySelectorAll<HTMLElement>('.document-page').forEach((page) => applyPageLayout(page, nextLayout));
            window.requestAnimationFrame(() => {
                pagesRef.current?.querySelectorAll<HTMLElement>('[data-page-content]').forEach(paginateAfterInput);
                handleInput(nextLayout);
            });
        }
        window.addEventListener('message', receiveLayoutSetup);
        return () => window.removeEventListener('message', receiveLayoutSetup);
    }, [layout, pageSetup, onPageSetupChange]);

    // Applies page margins and repeating header/footer previews to one page.
    function applyPageLayout(page: HTMLElement, pageLayout: PageLayout) {
        page.style.setProperty('--page-top', `${pageLayout.top}px`);
        page.style.setProperty('--page-right', `${pageLayout.right}px`);
        page.style.setProperty('--page-bottom', `${pageLayout.bottom}px`);
        page.style.setProperty('--page-left', `${pageLayout.left}px`);
        const cssText = (text: string) => `'${text.replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\n/g, '\\A ')}'`;
        page.style.setProperty('--header-text', cssText(pageLayout.header));
        page.style.setProperty('--footer-text', cssText(pageLayout.footer));
        page.style.setProperty('--header-visible', pageLayout.header ? 'block' : 'none');
        page.style.setProperty('--footer-visible', pageLayout.footer ? 'block' : 'none');
        const content = page.querySelector<HTMLElement>('[data-page-content]');
        const dimensions = getPageDimensions(pageSetup.size, pageSetup.orientation, pageSetup);
        if (content) content.style.height = `${dimensions.height - pageLayout.top - pageLayout.bottom}px`;
    }

    // Adds another editable page after the supplied page.
    function createNextPage(pageContent: HTMLElement) {
        const page = document.createElement('section');
        page.className = 'document-page';
        applyPageLayout(page, layout);
        const content = document.createElement('div');
        content.className = pageContent.className;
        content.setAttribute('data-page-content', 'true');
        content.setAttribute('contenteditable', 'true');
        content.setAttribute('role', 'textbox');
        content.setAttribute('aria-multiline', 'true');
        page.appendChild(content);
        pageContent.parentElement?.after(page);
        return content;
    }

    // Moves complete blocks onto later pages until each loaded page fits its printable area.
    function paginateLoadedContent() {
        const pagesRoot = pagesRef.current;
        if (!pagesRoot) return;
        const pageContents = Array.from(pagesRoot.querySelectorAll<HTMLElement>('[data-page-content]'));
        pageContents.forEach((pageContent) => {
            let nextPage = pageContent.parentElement?.nextElementSibling?.querySelector<HTMLElement>('[data-page-content]') ?? null;
            while (pageContent.scrollHeight > pageContent.clientHeight + 2 && pageContent.lastElementChild) {
                nextPage ??= createNextPage(pageContent);
                nextPage.insertBefore(pageContent.lastElementChild, nextPage.firstChild);
            }
        });
        pagesRoot.querySelectorAll<HTMLElement>('.document-page:empty').forEach((page) => page.remove());
    }

    // Splits overflowing page content at whole block boundaries and maintains a following page.
    function paginateAfterInput(pageContent: HTMLElement) {
        const pagesRoot = pagesRef.current;
        if (!pagesRoot) return;
        let nextPage = pageContent.parentElement?.nextElementSibling?.querySelector<HTMLElement>('[data-page-content]') ?? null;
        while (pageContent.scrollHeight > pageContent.clientHeight + 2 && pageContent.lastElementChild) {
            nextPage ??= createNextPage(pageContent);
            nextPage.insertBefore(pageContent.lastElementChild, nextPage.firstChild);
        }
        let currentPage = nextPage;
        while (currentPage && currentPage.scrollHeight > currentPage.clientHeight + 2 && currentPage.lastElementChild) {
            const following = currentPage.parentElement?.nextElementSibling?.querySelector<HTMLElement>('[data-page-content]') ?? createNextPage(currentPage);
            following.insertBefore(currentPage.lastElementChild, following.firstChild);
            currentPage = following;
        }
        pagesRoot.querySelectorAll<HTMLElement>('.document-page').forEach((page, index, allPages) => {
            if (index > 0 && !page.querySelector('[data-page-content]')?.childNodes.length && index === allPages.length - 1) page.remove();
        });
    }

    // Applies a formatting command to the saved document selection.
    function runCommand(command: string, value?: string) {
        restoreSelection();
        applyEditorCommand(command, value);
        saveSelection();
        handleInput();
    }

    // Makes Enter start a new paragraph and Shift+Enter insert a line break.
    function handleEditorKeyDown(event: React.KeyboardEvent<HTMLDivElement>) {
        if (event.key !== 'Enter') return;
        event.preventDefault();
        saveSelection();
        if (event.shiftKey) {
            runCommand('insertLineBreak');
        } else {
            runCommand('insertParagraph');
        }
        const page = (event.currentTarget as HTMLElement).closest<HTMLElement>('[data-page-content]');
        if (page) paginateAfterInput(page);
        handleInput();
    }

    React.useEffect(() => {
        pagesRef.current?.querySelectorAll<HTMLElement>('.document-page').forEach((page) => applyPageLayout(page, layout));
    }, [layout, pageSetup]);

    // Stores the current selection so toolbar controls can act on it after focus changes.
    function saveSelection() {
        const selection = window.getSelection();
        if (selection?.rangeCount && pagesRef.current?.contains(selection.anchorNode)) savedRangeRef.current = selection.getRangeAt(0).cloneRange();
    }

    // Restores the most recent selection inside the document canvas.
    function restoreSelection() {
        const selection = window.getSelection();
        if (!selection || !savedRangeRef.current || !pagesRef.current?.contains(savedRangeRef.current.startContainer)) return;
        selection.removeAllRanges();
        selection.addRange(savedRangeRef.current);
    }

    // Focuses the page containing the last cursor before restoring a toolbar selection.
    function focusSavedSelection() {
        const page = savedRangeRef.current?.startContainer instanceof Element
            ? savedRangeRef.current.startContainer.closest<HTMLElement>('[data-page-content]')
            : savedRangeRef.current?.startContainer.parentElement?.closest<HTMLElement>('[data-page-content]');
        (page ?? pagesRef.current?.querySelector<HTMLElement>('.document-page:last-child [data-page-content]'))?.focus();
        restoreSelection();
    }

    // Inserts a selected template field at the document cursor.
    function insertFieldToken() {
        const label = window.prompt('Custom field name (for example, applicant.full_name)', 'applicant.full_name');
        if (!label) return;
        const fieldName = label.trim().toLowerCase().replace(/[^a-z0-9_.-]+/g, '_').replace(/^[_.-]+|[_.-]+$/g, '');
        const name = `input.${fieldName}`;
        if (!name) return;
        focusSavedSelection();
        applyEditorCommand('insertText', `{{{${name}}}}`);
        saveSelection();
        handleInput();
    }

    // Inserts a basic table at the current cursor position.
    function insertTable() {
        const rows = Number(window.prompt('Number of rows (1–10)', '3'));
        const columns = Number(window.prompt('Number of columns (1–8)', '3'));
        if (!Number.isInteger(rows) || !Number.isInteger(columns) || rows < 1 || rows > 10 || columns < 1 || columns > 8) return;
        const table = document.createElement('table');
        table.className = 'template-table';
        const body = document.createElement('tbody');
        for (let rowIndex = 0; rowIndex < rows; rowIndex += 1) {
            const row = document.createElement('tr');
            for (let columnIndex = 0; columnIndex < columns; columnIndex += 1) {
                const cell = document.createElement(rowIndex === 0 ? 'th' : 'td');
                cell.className = 'template-cell';
                cell.textContent = rowIndex === 0 ? `Header ${columnIndex + 1}` : 'Text';
                row.appendChild(cell);
            }
            body.appendChild(row);
        }
        table.appendChild(body);
        insertNodeAtCursor(table);
        handleInput();
    }

    // Inserts a horizontal rule at the current cursor position.
    function insertSeparator() {
        insertNodeAtCursor(document.createElement('hr'));
        handleInput();
    }

    // Adds a conditional block with editable condition and content markers.
    function insertConditional() {
        const condition = window.prompt('Condition field name', 'include_clause');
        if (!condition) return;
        const name = condition.trim().toLowerCase().replace(/[^a-z0-9_-]+/g, '_').replace(/^[_-]+|[_-]+$/g, '');
        if (!name) return;
        const block = document.createElement('div');
        block.setAttribute('data-template-condition', name);
        block.className = 'template-condition';
        const start = document.createElement('div');
        start.setAttribute('data-condition-marker', 'start');
        start.textContent = `If ${name.replace(/[_-]+/g, ' ')}:`;
        const content = document.createElement('p');
        content.textContent = 'Optional content here';
        const end = document.createElement('div');
        end.setAttribute('data-condition-marker', 'end');
        end.textContent = 'End conditional section';
        block.append(start, content, end);
        insertNodeAtCursor(block);
        handleInput();
    }

    // Inserts a node at the selection or appends it to the document when no selection exists.
    function insertNodeAtCursor(node: Node) {
        focusSavedSelection();
        const selection = window.getSelection();
        const range = selection?.rangeCount && pagesRef.current?.contains(selection.anchorNode) ? selection.getRangeAt(0) : savedRangeRef.current;
        if (!range || !pagesRef.current?.contains(range.startContainer)) {
            const lastPage = pagesRef.current?.querySelector<HTMLElement>('.document-page:last-child [data-page-content]');
            lastPage?.appendChild(node);
            const endRange = document.createRange();
            if (lastPage) {
                endRange.selectNodeContents(lastPage);
                endRange.collapse(false);
                savedRangeRef.current = endRange;
                const selection = window.getSelection();
                selection?.removeAllRanges();
                selection?.addRange(endRange);
            }
            return;
        }
        range.deleteContents();
        range.insertNode(node);
        range.setStartAfter(node);
        range.collapse(true);
        if (selection) {
            selection.removeAllRanges();
            selection.addRange(range);
        }
        savedRangeRef.current = range.cloneRange();
    }

    const command = (label: string, icon: React.ReactNode, action: () => void) => <Button key={label} htmlType="button" type="ghost" variant="tertiary" size="icon" aria-label={label} title={label} onMouseDown={(event) => event.preventDefault()} onClick={action}>{icon}</Button>;
    return <main className="flex min-w-0 flex-1 flex-col">
        <PageStyles />
        <div className="flex min-h-[70px] flex-wrap items-center gap-1 border-b bg-background px-4" role="toolbar" aria-label="Document formatting">
            {command('Undo', <Undo2 className="h-4 w-4" />, () => runCommand('undo'))}{command('Redo', <Redo2 className="h-4 w-4" />, () => runCommand('redo'))}<span className="mx-2 h-7 w-px bg-border" />
            <label className="flex items-center gap-2 px-2 text-sm">Style<select aria-label="Paragraph style" className="max-w-28 bg-transparent py-2" defaultValue="P" onMouseDown={() => saveSelection()} onChange={(event) => { restoreSelection(); applyParagraphStyle(event.target.value as 'P' | 'H1' | 'H2' | 'H3' | 'BLOCKQUOTE'); saveSelection(); handleInput(); }}><option value="P">Normal text</option><option value="H1">Heading 1</option><option value="H2">Heading 2</option><option value="H3">Heading 3</option><option value="BLOCKQUOTE">Quote</option></select></label><label className="flex items-center gap-2 px-2 text-sm">Size<select aria-label="Text size" className="w-16 bg-transparent py-2" defaultValue="12" onMouseDown={() => saveSelection()} onChange={(event) => { restoreSelection(); applyFontSize(Number(event.target.value)); saveSelection(); handleInput(); }}><option value="8">8</option><option value="9">9</option><option value="10">10</option><option value="11">11</option><option value="12">12</option><option value="14">14</option><option value="16">16</option><option value="18">18</option><option value="24">24</option><option value="36">36</option></select> pt</label><span className="mx-2 h-7 w-px bg-border" />
            {command('Bold', <Bold className="h-4 w-4" />, () => runCommand('bold'))}{command('Italic', <Italic className="h-4 w-4" />, () => runCommand('italic'))}{command('Underline', <Underline className="h-4 w-4" />, () => runCommand('underline'))}<span className="mx-2 h-7 w-px bg-border" />
            {command('Align left', <AlignLeft className="h-4 w-4" />, () => runCommand('justifyLeft'))}{command('Align center', <AlignCenter className="h-4 w-4" />, () => runCommand('justifyCenter'))}{command('Align right', <AlignRight className="h-4 w-4" />, () => runCommand('justifyRight'))}{command('Bulleted list', <List className="h-4 w-4" />, () => runCommand('insertUnorderedList'))}{command('Numbered list', <ListOrdered className="h-4 w-4" />, () => runCommand('insertOrderedList'))}{command('Quote', <Quote className="h-4 w-4" />, () => runCommand('formatBlock', 'BLOCKQUOTE'))}
            {command('Insert table', <Table2 className="h-4 w-4" />, insertTable)}{command('Insert separator', <Minus className="h-4 w-4" />, insertSeparator)}
            <Button htmlType="button" type="outlined" variant="primary" size="sm" onMouseDown={(event) => event.preventDefault()} onClick={openLayoutSetup}><Settings2 className="mr-1 h-4 w-4" />Page setup</Button>
            <Button htmlType="button" type="outlined" variant="primary" size="sm" onMouseDown={(event) => event.preventDefault()} onClick={insertConditional}>If…</Button>
            <span className="mx-2 h-7 w-px bg-border" /><Button htmlType="button" type="outlined" variant="primary" size="sm" onMouseDown={(event) => event.preventDefault()} onClick={insertFieldToken}>{'{{}}'} Insert field</Button>
        </div>
        <div className="document-scroll-region min-h-0 flex-1 overflow-y-auto overflow-x-hidden bg-[#f5f5f2] px-4 py-7 dark:bg-muted/30 md:px-8">
            <div ref={pagesRef} className="document-page-stack mx-auto" style={{ '--page-width': `${getPageDimensions(pageSetup.size, pageSetup.orientation, pageSetup).width}px`, '--page-height': `${getPageDimensions(pageSetup.size, pageSetup.orientation, pageSetup).height}px` } as React.CSSProperties} onInput={(event) => { const page = (event.target as HTMLElement).closest<HTMLElement>('[data-page-content]'); if (page) paginateAfterInput(page); handleInput(); }} onKeyDown={(event) => handleEditorKeyDown(event)} onKeyUp={saveSelection} onMouseUp={saveSelection}>
                <section className="document-page"><div data-page-content="true" contentEditable suppressContentEditableWarning role="textbox" aria-label="Template document content" aria-multiline="true" className="document-page-content whitespace-normal font-serif text-[12pt] leading-[1.15] outline-none empty:before:text-muted-foreground empty:before:content-['Start_writing_your_document…'] [&_blockquote]:my-4 [&_blockquote]:border-l-2 [&_blockquote]:pl-4 [&_h1]:my-5 [&_h1]:text-[20pt] [&_h1]:font-bold [&_h2]:my-4 [&_h2]:text-[16pt] [&_h2]:font-semibold [&_h3]:my-3 [&_h3]:text-[14pt] [&_hr]:my-8 [&_hr]:border-t-2 [&_li]:ml-6 [&_ol]:list-decimal [&_p]:my-0 [&_table]:my-5 [&_table]:w-full [&_table]:border-collapse [&_th]:border [&_th]:bg-muted/70 [&_th]:p-2 [&_td]:p-2 [&_td]:border [&_[data-template-condition]]:my-4 [&_[data-template-condition]]:border-l-2 [&_[data-template-condition]]:border-[#777a25] [&_[data-template-condition]]:bg-[#f7f8ee] [&_[data-template-condition]]:px-4 [&_[data-template-condition]]:py-2 [&_ul]:list-disc" /></section>
            </div>
        </div>
    </main>;
}

// Defines configured page sizing and print page breaks for the document surface.
const pageStyles = `
    .document-scroll-region { display: block; height: 0; }
    .document-page-stack { display: flex; width: 100%; min-height: max-content; flex-direction: column; align-items: center; gap: 28px; padding-bottom: 28px; }
    .document-page { position: relative; width: var(--page-width); max-width: 100%; height: var(--page-height); flex: none; box-sizing: border-box; background: white; padding: var(--page-top, 96px) var(--page-right, 96px) var(--page-bottom, 96px) var(--page-left, 96px); box-shadow: 0 2px 16px rgba(0,0,0,.12); outline: 1px solid rgba(0,0,0,.05); }
    .document-page::before { content: var(--header-text, ''); display: var(--header-visible, none); position: absolute; top: 28px; left: var(--page-left, 96px); right: var(--page-right, 96px); color: #666; font: 12px sans-serif; white-space: pre-wrap; }
    .document-page::after { content: var(--footer-text, ''); display: var(--footer-visible, none); position: absolute; bottom: 28px; left: var(--page-left, 96px); right: var(--page-right, 96px); color: #666; font: 12px sans-serif; white-space: pre-wrap; }
    .document-page-content { box-sizing: border-box; height: calc(var(--page-height) - var(--page-top, 96px) - var(--page-bottom, 96px)); overflow: hidden; }
    .document-page-content p { margin: 0 0 8pt; }
    @media (max-width: 793px) { .document-page { width: 100%; } }
    @media print {
        .document-page-stack { display: block; width: auto; padding: 0; }
        .document-page { width: var(--page-width); height: var(--page-height); max-width: none; margin: 0; box-shadow: none; break-after: page; page-break-after: always; }
        .document-page:last-child { break-after: auto; page-break-after: auto; }
        .document-page-content { overflow: visible; }
    }
`;

// Resolves common paper dimensions at 96 CSS pixels per inch for the editor canvas.
function getPageDimensions(size: string, pageOrientation: 'portrait' | 'landscape', pageSetup?: PageSetup) {
    const dimensions = pageSetup?.width && pageSetup?.height
        ? { width: pageSetup.width, height: pageSetup.height }
        : ({ A4: { width: 794, height: 1123 }, A3: { width: 1123, height: 1587 }, Letter: { width: 816, height: 1056 }, Legal: { width: 816, height: 1344 } }[size] ?? { width: 794, height: 1123 });
    return pageOrientation === 'landscape' ? { width: dimensions.height, height: dimensions.width } : dimensions;
}

// Adds the configured page rules to this editor instance.
function PageStyles() { return <style>{pageStyles}</style>; }

