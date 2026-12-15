"use client";

import { cn } from "@neup/core/utils";
import { FileText, Gavel, Scale, FileCheck, FileWarning, Calendar, Briefcase, Mail } from "lucide-react";

type TimelineEvent = {
  id: string;
  date: string;
  title: string;
  description: string;
  type: "document" | "court" | "email" | "filing";
  status: "completed" | "pending" | "warning";
};

const timelineData: TimelineEvent[] = [
  {
    id: "1",
    date: "Oct 24, 2024",
    title: "Final Verdict Received",
    description: "The Supreme Court has issued the final verdict regarding the property dispute case #2023-889. Judgment is in favor of the plaintiff.",
    type: "court",
    status: "completed",
  },
  {
    id: "2",
    date: "Sep 15, 2024",
    title: "Closing Arguments Submitted",
    description: "Defense counsel submitted final written closing arguments via the e-filing portal.",
    type: "filing",
    status: "completed",
  },
  {
    id: "3",
    date: "Aug 02, 2024",
    title: "Expert Witness Testimony",
    description: "Dr. Sarah Jenkins provided expert testimony regarding the forensic accounting analysis.",
    type: "court",
    status: "completed",
  },
  {
    id: "4",
    date: "Jul 10, 2024",
    title: "Discovery Phase Deadline",
    description: "All discovery documents were exchanged. Opposing counsel requested an extension which was denied.",
    type: "document",
    status: "warning",
  },
  {
    id: "5",
    date: "Jun 12, 2024",
    title: "Motion to Dismiss Filed",
    description: "Opposing party filed a motion to dismiss based on lack of jurisdiction.",
    type: "filing",
    status: "completed",
  },
  {
    id: "6",
    date: "May 05, 2024",
    title: "Initial Complaint Filed",
    description: "Formal complaint filed with the District Court. Case assigned to Judge Reynolds.",
    type: "court",
    status: "completed",
  },
  {
    id: "7",
    date: "Apr 20, 2024",
    title: "Client Retainer Agreement Signed",
    description: "Client officially retained the firm for representation in the upcoming litigation.",
    type: "document",
    status: "completed",
  },
  {
    id: "8",
    date: "Apr 15, 2024",
    title: "Initial Consultation",
    description: "First meeting with the client to discuss potential legal action regarding commercial lease breach.",
    type: "email",
    status: "completed",
  },
];

const getIcon = (type: TimelineEvent["type"]) => {
  switch (type) {
    case "court": return Gavel;
    case "filing": return Scale;
    case "document": return FileText;
    case "email": return Mail;
    default: return Briefcase;
  }
};

const getStatusColor = (status: TimelineEvent["status"]) => {
  switch (status) {
    case "completed": return "bg-green-500";
    case "pending": return "bg-blue-500";
    case "warning": return "bg-amber-500";
    default: return "bg-gray-500";
  }
};

export default function Page() {
  return (
    <div className="p-4 md:p-6 space-y-6">
      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight text-foreground">Case Timeline</h1>
        <p className="text-muted-foreground mt-2">
          A chronological history of all case events, filings, and milestones.
        </p>
      </div>

      <div className="relative border-l-2 border-border ml-4 md:ml-6 space-y-12 py-4">
        {timelineData.map((event, index) => {
          const Icon = getIcon(event.type);
          const isLast = index === timelineData.length - 1;

          return (
            <div key={event.id} className="relative pl-8 md:pl-12">
              {/* Timeline Dot */}
              <div className={cn(
                "absolute -left-[9px] top-1 h-5 w-5 rounded-full border-4 border-white dark:border-background shadow-sm",
                getStatusColor(event.status)
              )} />

              {/* Content Card */}
              <div className="flex flex-col gap-1">
                <span className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                  <Calendar className="w-3 h-3" />
                  {event.date}
                </span>

                <div className="group relative mt-2 rounded-xl border bg-card p-6 shadow-sm transition-all hover:shadow-md">
                  <div className="flex items-start gap-4">
                    <div className={cn(
                      "rounded-lg p-2.5 bg-muted/50 text-foreground group-hover:bg-primary/10 group-hover:text-primary transition-colors"
                    )}>
                      <Icon className="w-5 h-5" />
                    </div>
                    <div className="flex-1 space-y-1">
                      <div className="flex items-center justify-between">
                        <h3 className="font-semibold tracking-tight text-lg">{event.title}</h3>
                        <span className={cn(
                          "text-xs px-2.5 py-0.5 rounded-full font-medium capitalize",
                          event.status === "completed" && "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400",
                          event.status === "warning" && "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400",
                          event.status === "pending" && "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400",
                        )}>
                          {event.status}
                        </span>
                      </div>
                      <p className="text-muted-foreground text-sm leading-relaxed">
                        {event.description}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
