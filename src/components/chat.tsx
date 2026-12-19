import { CheckCheck, Send, ShieldCheck } from "lucide-react";
import { useEffect, useRef, type FormEvent, type ReactNode } from "react";
import { LogoMark } from "@/components/logo";
import { BRAND } from "@/lib/config";
import { usePrefs } from "@/lib/preferences";

export type ChatRole = "client" | "admin";

const when = (value: string | null) =>
  value ? new Date(value).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" }) : "";

/** The purple "Admin" tag that marks everything written by the AT_PLUS_1 team. */
export function AdminBadge() {
  const { tr } = usePrefs();
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-[#a48bff]/40 bg-[#7b61ff]/25 px-2 py-0.5 text-[10px] font-bold text-[#d6ccff]">
      <ShieldCheck className="size-3" />
      {tr("أدمن", "Admin")}
    </span>
  );
}

/**
 * One message. Clients are always cyan and the team is always purple with the logo
 * and the Admin tag, whoever is looking; `own` only decides which side it sits on.
 */
export function ChatBubble({
  role,
  own,
  name,
  body,
  time,
  read,
}: {
  role: ChatRole;
  own: boolean;
  name: string;
  body: string;
  time: string | null;
  read?: boolean;
}) {
  const { tr } = usePrefs();
  const admin = role === "admin";
  return (
    <div data-testid={`chat-${role}`} className={`flex items-end gap-2.5 ${own ? "flex-row-reverse" : ""}`}>
      {admin ? (
        <LogoMark className="size-9 rounded-xl" />
      ) : (
        <div className="grid size-9 shrink-0 place-items-center rounded-full bg-gradient-to-br from-[#2bb9de] to-[#3f8cff] text-xs font-bold">
          {name.trim().charAt(0).toUpperCase() || "•"}
        </div>
      )}
      <div
        className={`max-w-[82%] min-w-0 rounded-2xl border px-4 py-3 sm:max-w-[70%] ${
          admin ? "border-[#8b6cff]/35 bg-[#7b61ff]/15" : "border-[#64d9ff]/25 bg-[#64d9ff]/10"
        }`}
      >
        <div className="flex flex-wrap items-center gap-2">
          <span className={`text-xs font-bold ${admin ? "text-[#cfc4ff]" : "text-[#8fe3ff]"}`}>
            {admin ? tr(`فريق ${BRAND}`, `${BRAND} team`) : name || tr("عميل", "Client")}
          </span>
          {admin ? (
            <AdminBadge />
          ) : (
            <span className="rounded-full border border-[#64d9ff]/30 bg-[#64d9ff]/15 px-2 py-0.5 text-[10px] font-bold text-[#a6eaff]">
              {tr("عميل", "Client")}
            </span>
          )}
        </div>
        <p className="mt-2 text-sm leading-7 break-words whitespace-pre-wrap text-slate-100">{body}</p>
        <div className="mt-2 flex items-center gap-2 text-[11px] text-slate-400">
          <time>{when(time)}</time>
          {own && read ? (
            <span className="inline-flex items-center gap-1 text-[#8fe3ff]">
              <CheckCheck className="size-3.5" />
              {tr("تمت القراءة", "Read")}
            </span>
          ) : null}
        </div>
      </div>
    </div>
  );
}

/** The scrolling list of bubbles; it follows the newest message. */
export function ChatScroll({ count, children }: { count: number; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const box = ref.current;
    if (box) box.scrollTop = box.scrollHeight;
  }, [count]);
  return (
    <div ref={ref} className="h-[52vh] min-h-[280px] space-y-4 overflow-y-auto overscroll-contain p-4 [scrollbar-width:thin] sm:p-5">
      {children}
    </div>
  );
}

export function ChatComposer({
  value,
  onChange,
  onSubmit,
  sending,
  placeholder,
}: {
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
  sending: boolean;
  placeholder: string;
}) {
  const { tr } = usePrefs();
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (value.trim()) onSubmit();
  };
  return (
    <form onSubmit={submit} className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-3 border-t border-white/[0.07] p-3 sm:p-4">
      <textarea
        required
        rows={2}
        maxLength={4000}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
        className="w-full resize-none rounded-xl border border-white/10 bg-[#0d1120] p-3 text-sm outline-hidden focus:border-[#64d9ff]/50"
      />
      <button
        type="submit"
        disabled={sending || !value.trim()}
        className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-gradient-to-l from-[#54bfff] to-[#7b61ff] px-4 text-sm font-bold disabled:opacity-60"
      >
        <Send className="size-4" />
        <span className="hidden sm:inline">{sending ? tr("جارٍ الإرسال...", "Sending...") : tr("إرسال", "Send")}</span>
        <span className="sr-only sm:hidden">{tr("إرسال", "Send")}</span>
      </button>
    </form>
  );
}
