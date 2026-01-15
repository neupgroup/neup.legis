export default function Page() {
  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold tracking-tight">Templates</h1>
        <p className="text-muted-foreground">Browse and use legal templates for your documents.</p>
      </div>
      <div className="rounded-xl border bg-card text-card-foreground shadow">
         <div className="p-6">Content goes here</div>
      </div>
    </div>
  );
}
