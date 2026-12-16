import { useId } from "react";
import { cn } from "@/lib/utils";

export function LogoMark({ className }: { className?: string }) {
  const id = useId();
  return (
    <svg viewBox="0 0 64 64" className={cn("size-9 shrink-0", className)} aria-hidden="true">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="var(--brand-cyan)" />
          <stop offset="0.5" stopColor="var(--brand-sky)" />
          <stop offset="1" stopColor="var(--brand-violet)" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="16" fill="var(--brand-navy)" />
      <rect x="3" y="3" width="58" height="58" rx="13" fill="none" stroke={`url(#${id})`} strokeWidth="3" />
      <path d="M14 32h18M23 23v18" stroke={`url(#${id})`} strokeWidth="6" strokeLinecap="round" />
      <path
        d="M38 25l7-5v25"
        fill="none"
        stroke="var(--on-brand)"
        strokeWidth="6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)} dir="ltr">
      <LogoMark />
      <span className="text-lg font-extrabold tracking-tight text-foreground">
        AT<span className="text-gradient">_PLUS_</span>1
      </span>
    </span>
  );
}
