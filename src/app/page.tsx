import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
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
    <div className="flex flex-col items-center justify-center min-h-full p-4 md:p-8">
      <div className="text-center mb-12">
        <h1 className="text-4xl md:text-5xl font-bold text-foreground font-headline">Welcome to NeupLegis</h1>
        <p className="mt-4 text-lg text-muted-foreground max-w-2xl mx-auto">
          Your AI-powered legal partner. Streamline your legal processes, from research and document generation to finding the right lawyer.
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3 w-full max-w-6xl">
        {features.map((feature) => (
          <Card key={feature.title} className="flex flex-col hover:shadow-lg transition-shadow duration-300">
            <CardHeader className="flex flex-row items-center gap-4 pb-4">
              {feature.icon}
              <CardTitle className="font-headline text-xl">{feature.title}</CardTitle>
            </CardHeader>
            <CardContent className="flex-grow">
              <CardDescription>{feature.description}</CardDescription>
            </CardContent>
            <div className="p-6 pt-0">
               <Button asChild className="w-full" variant="outline">
                <Link href={feature.href}>
                  Go to {feature.title}
                  <ChevronRight className="w-4 h-4 ml-2" />
                </Link>
              </Button>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
