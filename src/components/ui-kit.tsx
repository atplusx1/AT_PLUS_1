import { Eye, EyeOff } from "lucide-react";
import { useState, type InputHTMLAttributes, type ReactNode, type TextareaHTMLAttributes } from "react";
import { usePrefs } from "@/lib/preferences";
import { cn } from "@/lib/utils";

const base =
  "inline-flex items-center justify-center gap-2 rounded-full font-semibold transition-all duration-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:pointer-events-none disabled:opacity-60";

const sizes = { sm: "h-10 px-4 text-sm", md: "h-11 px-6 text-sm", lg: "h-13 px-8 text-base" };

const variants = {
  primary: "bg-cta-gradient text-on-brand shadow-glow hover:-translate-y-0.5 hover:brightness-110",
  outline: "border border-input bg-surface text-foreground backdrop-blur hover:border-primary hover:text-primary",
  ghost: "text-foreground hover:bg-accent",
};

export function btn(variant: keyof typeof variants = "primary", size: keyof typeof sizes = "md", extra?: string) {
  return cn(base, sizes[size], variants[variant], extra);
}

export const inputClass =
  "w-full rounded-xl border border-input bg-background/60 px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground transition-colors focus:border-primary focus:outline-hidden focus:ring-3 focus:ring-ring/25";

type FieldProps = { label: string; error?: string | undefined; id: string };

export function Field({ label, error, id, ...props }: FieldProps & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div>
      <label htmlFor={id} className="mb-2 block text-sm font-medium text-foreground">
        {label}
      </label>
      {props.type === "password" ? (
        <PasswordInput id={id} className={inputClass} aria-invalid={error ? true : undefined} {...props} />
      ) : (
        <input id={id} className={inputClass} aria-invalid={error ? true : undefined} {...props} />
      )}
      {error ? <p className="mt-1.5 text-xs text-destructive">{error}</p> : null}
    </div>
  );
}

/** A password box with an eye button that shows or hides what was typed. */
export function PasswordInput({ className, dir, ...props }: Omit<InputHTMLAttributes<HTMLInputElement>, "type">) {
  const { tr } = usePrefs();
  const [shown, setShown] = useState(false);
  const label = shown ? tr("إخفاء كلمة المرور", "Hide password") : tr("إظهار كلمة المرور", "Show password");
  return (
    <div dir={dir} className="relative">
      <input {...props} type={shown ? "text" : "password"} className={cn(className, "pe-11")} />
      <button
        type="button"
        onClick={() => setShown((value) => !value)}
        aria-label={label}
        aria-pressed={shown}
        title={label}
        className="absolute inset-y-0 end-0 grid w-11 place-items-center rounded-e-xl text-slate-400 transition hover:text-foreground"
      >
        {shown ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
      </button>
    </div>
  );
}

export function TextAreaField({
  label,
  error,
  id,
  ...props
}: FieldProps & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <div>
      <label htmlFor={id} className="mb-2 block text-sm font-medium text-foreground">
        {label}
      </label>
      <textarea id={id} className={cn(inputClass, "min-h-36 resize-y")} aria-invalid={error ? true : undefined} {...props} />
      {error ? <p className="mt-1.5 text-xs text-destructive">{error}</p> : null}
    </div>
  );
}

export function Notice({ tone, children }: { tone: "error" | "success" | "info"; children: ReactNode }) {
  const tones = {
    error: "border-destructive/40 bg-destructive/10 text-destructive",
    success: "border-success/40 bg-success/10 text-success",
    info: "border-primary/40 bg-primary/10 text-foreground",
  };
  return (
    <div role={tone === "error" ? "alert" : "status"} className={cn("rounded-xl border px-4 py-3 text-sm", tones[tone])}>
      {children}
    </div>
  );
}

export function SectionHeading({
  eyebrow,
  title,
  subtitle,
  align = "center",
}: {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  align?: "center" | "start";
}) {
  return (
    <div className={cn("max-w-2xl", align === "center" ? "mx-auto text-center" : "text-start")}>
      {eyebrow ? (
        <span className="inline-flex items-center rounded-full border border-primary/30 bg-primary/10 px-3.5 py-1 text-xs font-semibold text-primary">
          {eyebrow}
        </span>
      ) : null}
      <h2 className="mt-4 text-3xl leading-tight font-extrabold tracking-tight text-foreground sm:text-4xl">{title}</h2>
      {subtitle ? <p className="mt-4 text-base leading-relaxed text-muted-foreground sm:text-lg">{subtitle}</p> : null}
    </div>
  );
}

export function PageHeader({ eyebrow, title, subtitle }: { eyebrow?: string; title: string; subtitle?: string }) {
  return (
    <header className="relative overflow-hidden border-b border-border pt-32 pb-14 sm:pt-40 sm:pb-20">
      <div className="bg-grid absolute inset-0" aria-hidden="true" />
      <div
        className="absolute start-1/2 top-0 h-72 w-[42rem] max-w-full -translate-x-1/2 rounded-full bg-brand-sky/20 blur-3xl rtl:translate-x-1/2"
        aria-hidden="true"
      />
      <div className="relative mx-auto max-w-4xl px-5 text-center">
        {eyebrow ? (
          <span className="inline-flex items-center rounded-full border border-primary/30 bg-primary/10 px-3.5 py-1 text-xs font-semibold text-primary">
            {eyebrow}
          </span>
        ) : null}
        <h1 className="animate-fade-up mt-5 text-4xl leading-tight font-extrabold tracking-tight text-foreground sm:text-5xl">
          {title}
        </h1>
        {subtitle ? (
          <p className="animate-fade-up mx-auto mt-5 max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
            {subtitle}
          </p>
        ) : null}
      </div>
    </header>
  );
}

export function Container({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("mx-auto w-full max-w-7xl px-5 sm:px-8", className)}>{children}</div>;
}
