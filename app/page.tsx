import { Button } from '@neup/components/ui/button';
import { CardGroup, CardGroupItem } from '@/components/ui/card-group';
import { Bot, FileText, Gavel, Users, BookOpen, FilePlus, ChevronRight } from 'lucide-react';
import Link from 'next/link';

const features = [
  {
    title: 'AI Legal Assistant',
    description: 'Ask legal questions in simple language and get insights on relevant laws and cases.',
    href: '/legal-assistant',
    icon: <Bot className="w-8 h-8 text-primary" />,
  },
  {
    title: 'Document Generator',
    description: 'Instantly generate legal documents using AI-powered templates.',
    href: '/document-generator',
    icon: <FileText className="w-8 h-8 text-primary" />,
  },
  {
    title: 'Lawyer Marketplace',
    description: 'Find and hire lawyers filtered by expertise, region, and pricing.',
    href: '/lawyers',
    icon: <Users className="w-8 h-8 text-primary" />,
  },
  {
    title: 'Legal Action Facilitator',
    description: 'Facilitate actions like copyright strikes and legal notices with AI assistance.',
    href: '/legal-actions',
    icon: <Gavel className="w-8 h-8 text-primary" />,
  },
  {
    title: 'Legal Knowledge Base',
    description: 'A searchable database of laws and clauses translated into plain language.',
    href: '/knowledge-base',
    icon: <BookOpen className="w-8 h-8 text-primary" />,
  },
  {
    title: 'Case Filing Portal',
    description: 'A dedicated portal to streamline the process of filing new legal cases.',
    href: '/file-case',
    icon: <FilePlus className="w-8 h-8 text-primary" />,
  },
];

export default function Home() {
  return (
    <div className="p-4 md:p-6 space-y-6">
      <div className="mb-12">
        <h1 className="text-4xl md:text-5xl font-bold text-foreground font-headline">Welcome to Neup.Legis</h1>
        <p className="mt-4 text-lg text-muted-foreground max-w-2xl">
          Your AI-powered legal partner. Streamline your legal processes, from research and document generation to finding the right lawyer.
        </p>
      </div>

      <CardGroup className="max-w-6xl">
        {features.map((feature) => (
          <CardGroupItem key={feature.title} className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div className="flex items-center gap-4">
              {feature.icon}
              <div>
                <h2 className="font-headline text-xl font-semibold">{feature.title}</h2>
                <p className="mt-1 text-sm text-muted-foreground">{feature.description}</p>
              </div>
            </div>
            <div className="shrink-0 md:w-56">
              <Button asChild className="w-full" variant="outline">
                <Link href={feature.href}>
                  Go to {feature.title}
                  <ChevronRight className="w-4 h-4 ml-2" />
                </Link>
              </Button>
            </div>
          </CardGroupItem>
        ))}
      </CardGroup>
    </div>
  );
}
