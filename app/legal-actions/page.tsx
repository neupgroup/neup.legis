"use client";

import { Button } from "@neup/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@neup/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@neup/components/ui/dialog";
import { Input } from "@neup/components/ui/input";
import { Label } from "@neup/components/ui/label";
import { Textarea } from "@neup/components/ui/textarea";
import { Copyright, FileWarning, ShieldAlert } from "lucide-react";
import { useState } from "react";

const legalActions = [
  {
    title: "File Copyright Strike",
    description: "Submit a takedown notice for infringement of your copyrighted material.",
    icon: <Copyright className="w-8 h-8 text-primary" />,
    form: {
      title: "Copyright Strike Form",
      description: "Provide details about the infringement.",
      fields: [
        { name: "infringingUrl", label: "Infringing URL", placeholder: "https://example.com/stolen-content" },
        { name: "originalUrl", label: "Original Work URL", placeholder: "https://your-site.com/original-work" },
      ]
    }
  },
  {
    title: "Send Legal Notice",
    description: "Draft and send a formal legal notice to another party.",
    icon: <FileWarning className="w-8 h-8 text-primary" />,
    form: {
      title: "Legal Notice Details",
      description: "Fill in the recipient's details and the reason for the notice.",
      fields: [
        { name: "recipientName", label: "Recipient Name", placeholder: "Jane Smith" },
        { name: "recipientAddress", label: "Recipient Address", placeholder: "123 Main St, Anytown, USA" },
      ]
    }
  },
  {
    title: "Prepare FIR Draft",
    description: "Create a draft for a First Information Report (FIR) to submit to the police.",
    icon: <ShieldAlert className="w-8 h-8 text-primary" />,
    form: {
      title: "FIR Draft Preparation",
      description: "Outline the incident details for your FIR.",
      fields: [
        { name: "incidentDate", label: "Date of Incident", type: "date" },
      ]
    }
  },
];

export default function LegalActionsPage() {
  const [open, setOpen] = useState(false);

  return (
    <div className="p-4 md:p-6 space-y-8">
      <header className="text-center">
        <h1 className="text-3xl font-bold font-headline">Legal Action Facilitator</h1>
        <p className="text-muted-foreground mt-2">Initiate legal actions with AI-assisted drafting.</p>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {legalActions.map((action) => (
          <Dialog key={action.title} onOpenChange={setOpen}>
            <Card className="flex flex-col hover:shadow-lg transition-shadow duration-300">
              <CardHeader>
                <div className="flex items-center gap-4">
                    {action.icon}
                    <CardTitle className="font-headline text-xl">{action.title}</CardTitle>
                </div>
              </CardHeader>
              <CardContent className="flex-grow">
                <CardDescription>{action.description}</CardDescription>
              </CardContent>
              <div className="p-6 pt-0">
                <DialogTrigger asChild>
                  <Button className="w-full">Proceed</Button>
                </DialogTrigger>
              </div>
            </Card>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>{action.form.title}</DialogTitle>
                <DialogDescription>{action.form.description}</DialogDescription>
              </DialogHeader>
              <div className="space-y-4 py-4">
                {action.form.fields.map(field => (
                    <div className="space-y-2" key={field.name}>
                        <Label htmlFor={field.name}>{field.label}</Label>
                        <Input id={field.name} placeholder={field.placeholder} type={field.type || "text"} />
                    </div>
                ))}
                <div className="space-y-2">
                  <Label>Describe the Issue</Label>
                  <Textarea placeholder="Our AI will help refine your wording..." rows={5}/>
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
                <Button>Generate with AI</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        ))}
      </div>
    </div>
  );
}
