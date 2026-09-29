import Image from 'next/image';
import Link from 'next/link';

export function Wordmark({ href = '/' }: { href?: string }) {
  return (
    <Link
      href={href}
      className="group flex items-center gap-2.5 rounded-md outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      <Image src="/gdg.svg" alt="" width={34} height={34} className="transition-transform group-hover:scale-105" />
      <span className="flex items-baseline gap-1.5 whitespace-nowrap font-display text-[15px] leading-none font-semibold tracking-tight">
        GDG on Campus
        <span className="rounded bg-muted px-1.5 py-0.5 font-mono text-[11px] font-medium text-muted-foreground">
          TIU
        </span>
      </span>
      <span className="sr-only">Home</span>
    </Link>
  );
}
