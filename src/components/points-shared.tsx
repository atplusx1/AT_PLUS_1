import { useState } from "react";
import { usePrefs, type L } from "@/lib/preferences";
import { pointsError } from "@/lib/points";

export const glass = "rounded-2xl border border-white/[0.08] bg-white/[0.035] p-4 backdrop-blur-xl sm:p-5";
export const chip = "rounded-full px-2.5 py-1 text-xs";
export const num = (value: number) => value.toLocaleString("en-US");

export function useWhen() {
  const { lang } = usePrefs();
  return (iso: string | null) =>
    iso ? new Date(iso).toLocaleString(lang === "ar" ? "ar-EG" : "en-GB", { dateStyle: "medium", timeStyle: "short" }) : "";
}

/** Runs one points action and keeps the message the person should see: what the database refused, or that it worked. */
export function usePointsAction(onDone: () => void) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<L | null>(null);
  const [done, setDone] = useState<L | null>(null);
  const run = async (work: () => Promise<L | void>, success?: L) => {
    setBusy(true);
    setError(null);
    setDone(null);
    try {
      const message = await work();
      setDone(message ?? success ?? null);
      onDone();
      return true;
    } catch (cause) {
      console.error("[points] action failed", cause);
      setError(pointsError(cause));
      return false;
    } finally {
      setBusy(false);
    }
  };
  return { busy, error, done, run, clear: () => (setError(null), setDone(null)) };
}

export function ActionStatus({ action }: { action: { error: L | null; done: L | null } }) {
  const { pick } = usePrefs();
  if (action.error)
    return (
      <p role="alert" className="rounded-xl border border-red-400/20 bg-red-400/5 p-3 text-sm text-red-200">
        {pick(action.error)}
      </p>
    );
  if (action.done)
    return (
      <p role="status" className="rounded-xl border border-emerald-400/20 bg-emerald-400/5 p-3 text-sm text-emerald-200">
        {pick(action.done)}
      </p>
    );
  return null;
}

export function Tabs<T extends string>({ tabs, active, onChange }: { tabs: readonly (readonly [T, L, number?])[]; active: T; onChange: (tab: T) => void }) {
  const { pick } = usePrefs();
  return (
    <div className="flex flex-wrap gap-2" role="tablist">
      {tabs.map(([key, label, badge]) => (
        <button
          key={key}
          role="tab"
          aria-selected={active === key}
          onClick={() => onChange(key)}
          className={`inline-flex h-10 items-center gap-2 rounded-xl border px-4 text-sm ${active === key ? "border-[#00E5FF]/40 bg-[#00E5FF]/10 text-[#7df1ff]" : "border-white/10 text-slate-300 hover:bg-white/[0.04]"}`}
        >
          {pick(label)}
          {badge ? <span className="grid h-5 min-w-5 place-items-center rounded-full bg-red-500 px-1 text-[11px] font-bold text-white">{badge}</span> : null}
        </button>
      ))}
    </div>
  );
}

export function Empty({ children }: { children: string }) {
  return <p className="rounded-xl bg-white/[0.03] p-5 text-sm text-slate-400">{children}</p>;
}
