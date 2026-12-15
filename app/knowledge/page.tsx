import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@neup/components/ui/accordion";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@neup/components/ui/card";
import { Input } from "@neup/components/ui/input";
import { Search } from "lucide-react";

const knowledgeBaseContent = [
  {
    category: "Intellectual Property Law",
    items: [
      {
        title: "What is a copyright?",
        content: "Copyright is a legal right that grants the creator of an original work exclusive rights for its use and distribution. This usually includes literary, artistic, musical, and dramatic works.",
        caseExample: "A photographer who finds their photo used on a commercial website without permission can file a copyright infringement claim."
      },
      {
        title: "Understanding Trademarks",
        content: "A trademark is a recognizable sign, design, or expression which identifies products or services of a particular source from those of others. It can be a name, logo, or slogan.",
        caseExample: "A new soda company cannot use a logo that is confusingly similar to Coca-Cola's iconic script logo."
      }
    ]
  },
  {
    category: "Contract Law",
    items: [
      {
        title: "Elements of a Valid Contract",
        content: "A valid contract typically includes an offer, acceptance, consideration, mutual consent, and a legal purpose. All parties must have the capacity to enter into the contract.",
        caseExample: "If a freelance designer agrees to create a logo for a client for $500, a valid contract is formed once both parties agree to the terms."
      },
      {
        title: "What constitutes a breach of contract?",
        content: "A breach of contract occurs when one party fails to fulfill their obligations as outlined in the contract without a legal excuse. The non-breaching party can seek legal remedies.",
        caseExample: "If a construction company fails to complete a building project by the agreed-upon deadline, they may be in breach of contract."
      }
    ]
  },
  {
    category: "Family Law",
    items: [
        {
          title: "Grounds for Divorce",
          content: "Grounds for divorce vary by jurisdiction but often include 'no-fault' options, where no specific reason is needed, and 'fault-based' options like adultery or abandonment.",
          caseExample: "In a no-fault state, a couple can file for divorce by citing 'irreconcilable differences' without blaming either party."
        },
    ]
  }
];

export default function KnowledgeBasePage() {
  return (
    <div className="p-4 md:p-6 max-w-4xl mx-auto space-y-8">
      <header className="text-center">
        <h1 className="text-3xl font-bold font-headline">Legal Knowledge Base</h1>
        <p className="text-muted-foreground mt-2">Explore simplified explanations of common legal topics and laws.</p>
      </header>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
        <Input placeholder="Search laws and clauses..." className="pl-10" />
      </div>

      <Card>
        <CardContent className="p-6">
          <Accordion type="single" collapsible className="w-full">
            {knowledgeBaseContent.map((categoryItem) => (
              <AccordionItem value={categoryItem.category} key={categoryItem.category}>
                <AccordionTrigger className="text-xl font-headline">{categoryItem.category}</AccordionTrigger>
                <AccordionContent className="space-y-4 pt-2">
                  {categoryItem.items.map((item) => (
                    <div key={item.title} className="p-4 border rounded-lg bg-background">
                       <h4 className="font-semibold text-md">{item.title}</h4>
                       <p className="text-muted-foreground text-sm mt-1">{item.content}</p>
                       <p className="text-xs text-primary/80 mt-2 p-2 bg-primary/10 rounded-md">
                         <span className="font-semibold">Example:</span> {item.caseExample}
                       </p>
                    </div>
                  ))}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </CardContent>
      </Card>
    </div>
  );
}
