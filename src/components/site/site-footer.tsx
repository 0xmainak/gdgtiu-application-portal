export function SiteFooter() {
  return (
    <footer className="border-t border-white/5 bg-[#1E2028]">
      <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-8 text-sm text-[#a1a1aa] sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <p>
          <span className="font-display font-medium text-white">GDG on Campus TIU</span> · Core team recruitment
        </p>
        <div className="flex items-center gap-1.5" aria-hidden>
          <span className="size-2 rounded-full bg-[#4285F4]" />
          <span className="size-2 rounded-full bg-[#EA4335]" />
          <span className="size-2 rounded-full bg-[#FBBC05]" />
          <span className="size-2 rounded-full bg-[#34A853]" />
        </div>
      </div>
    </footer>
  );
}
