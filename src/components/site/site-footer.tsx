export function SiteFooter() {
  return (
    <footer className="border-t border-border/60">
      <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-8 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <p>
          <span className="font-display font-medium text-foreground">GDG on Campus TIU</span> · Core team recruitment
        </p>
        <div className="flex items-center gap-1.5" aria-hidden>
          <span className="size-2 rounded-full bg-gdg-blue" />
          <span className="size-2 rounded-full bg-gdg-red" />
          <span className="size-2 rounded-full bg-gdg-yellow" />
          <span className="size-2 rounded-full bg-gdg-green" />
        </div>
      </div>
    </footer>
  );
}
