export default function Page() {
  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold tracking-tight">Documents</h1>
        <p className="text-muted-foreground">Manage and organize all your case-related files.</p>
      </div>
      <div className="grid gap-4 md:grid-cols-3">
        {/* Placeholder Content */}
        <div className="aspect-video rounded-xl bg-muted/50 border flex items-center justify-center text-muted-foreground">
          Document Preview
        </div>
        <div className="aspect-video rounded-xl bg-muted/50 border flex items-center justify-center text-muted-foreground">
          Document Preview
        </div>
        <div className="aspect-video rounded-xl bg-muted/50 border flex items-center justify-center text-muted-foreground">
          Document Preview
        </div>
      </div>
    </div>
  );
}
