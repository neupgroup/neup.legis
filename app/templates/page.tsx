import Link from 'next/link';
import { prisma } from '@neup/core/database/prisma';
import { Button } from '@neup/components/ui/button';
import { CardGroup, CardGroupItem } from '@/components/ui/card-group';
import { Plus, FileText, Search } from 'lucide-react';
import { Input } from '@neup/components/ui/input';

type TemplateSearchParams = { profile?: string | string[]; q?: string | string[]; search?: string | string[] };

// Returns the first non-empty value from a search parameter.
function getSearchValue(value: string | string[] | undefined) {
    return (Array.isArray(value) ? value[0] : value)?.trim() ?? '';
}

// Loads saved templates for display in the template library.
async function getTemplates() {
    try {
        return await prisma.template.findMany({ orderBy: { createdOn: 'desc' } });
    } catch (error) {
        console.error('Failed to load templates:', error);
        return [];
    }
}

// Renders the template library with cards that open document generation.
export default async function TemplatesPage({ searchParams }: { searchParams: Promise<TemplateSearchParams> }) {
    const query = await searchParams;
    const activeProfile = getSearchValue(query.profile);
    const searchTerm = getSearchValue(query.q) || getSearchValue(query.search);
    const profileQuery = activeProfile ? `?profile=${encodeURIComponent(activeProfile)}` : '';
    const allTemplates = await getTemplates();
    const normalizedSearch = searchTerm.toLocaleLowerCase();
    const templates = normalizedSearch
        ? allTemplates.filter((template) => `${template.title} ${template.description ?? ''}`.toLocaleLowerCase().includes(normalizedSearch))
        : allTemplates;
    return (
        <div className="p-4 md:p-6 space-y-6">
            <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                <div>
                    <h1 className="text-3xl font-bold font-headline">Templates</h1>
                    <p className="text-muted-foreground mt-2">Browse and use legal templates for your documents.</p>
                </div>
                <div className="relative w-full md:w-64">
                    <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                    <Input
                        type="search"
                        name="q"
                        defaultValue={searchTerm}
                        placeholder="Search templates..."
                        className="w-full bg-background pl-8"
                    />
                </div>
            </div>

            <CardGroup>
                <CardGroupItem className="group p-0">
                    <Link
                        href={`/templates/create${profileQuery}`}
                        className="flex min-h-24 w-full items-center gap-4 rounded-[inherit] p-4 outline-none transition-colors hover:bg-accent/50 focus-visible:ring-2 focus-visible:ring-ring"
                    >
                        <div className="shrink-0 rounded-lg bg-primary/10 p-2 text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                            <Plus className="h-6 w-6" />
                        </div>
                        <div>
                            <h2 className="text-lg font-semibold transition-colors group-hover:text-primary">Create Template</h2>
                            <p className="mt-1 text-sm text-muted-foreground">Add a new reusable legal document template.</p>
                        </div>
                    </Link>
                </CardGroupItem>
                {templates.map((template) => (
                    <CardGroupItem key={template.id} className="group p-0">
                        <Link
                            href={`/templates/${template.slug}--${template.id}${profileQuery}`}
                            className="flex min-h-24 w-full flex-col gap-4 rounded-[inherit] p-4 outline-none transition-colors hover:bg-accent/50 focus-visible:ring-2 focus-visible:ring-ring md:flex-row md:items-center md:justify-between"
                        >
                            <div className="flex min-w-0 items-start gap-4">
                                <div className="shrink-0 rounded-lg bg-primary/10 p-2 text-primary">
                                    <FileText className="h-6 w-6" />
                                </div>
                                <div className="min-w-0">
                                    <div className="mb-2 flex flex-wrap items-center gap-2">
                                        <h2 className="text-lg font-semibold transition-colors group-hover:text-primary">{template.title}</h2>
                                        <span className="shrink-0 rounded-full bg-muted px-2 py-1 text-xs font-medium text-muted-foreground">Template</span>
                                    </div>
                                    <p className="line-clamp-2 text-sm text-muted-foreground">{template.description || 'Generate a legal document from this template.'}</p>
                                </div>
                            </div>
                        </Link>
                    </CardGroupItem>
                ))}
                {templates.length === 0 && (
                    <div className="col-span-full rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">
                        {searchTerm ? 'No templates match your search.' : 'No templates are available yet.'}
                    </div>
                )}
            </CardGroup>
        </div>
    );
}
