import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Check, ClipboardList, Copy, Eye, Globe, LogOut, UserCheck, Wallet } from "lucide-react";
import { Area, AreaChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useCallback, useEffect, useState } from "react";
import { LogoMark } from "@/components/logo";
import { useSession } from "@/lib/auth";
import { loadMyDashboard, PAYMENT_STATE_LABELS, PLATFORM_LABELS, referralLink, REQUEST_STATE_LABELS, type MyDashboard } from "@/lib/creators";
import { usePrefs } from "@/lib/preferences";
import { supabase } from "@/lib/supabase";

export const Route = createFileRoute("/creator/")({
  head: () => ({
    meta: [
      { title: "AT_PLUS_1 | Creator Analytics" },
      { name: "description", content: "لوحة المسوّق في AT_PLUS_1: الزيارات والتسجيلات والطلبات والعملاء المدفوعون." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: CreatorDashboard,
});

const glass = "rounded-2xl border border-white/[0.08] bg-white/[0.035] p-4 backdrop-blur-xl sm:p-5";
const num = (value: number) => Number(value).toLocaleString("en-US");
const tooltipStyle = { background: "#0b1130", border: "1px solid #2a3a78", borderRadius: 12, color: "#fff", fontSize: 12 };

function CopyField({ label, value }: { label: string; value: string }) {
  const { tr } = usePrefs();
  const [copied, setCopied] = useState(false);
  return (
    <div className="grid gap-1.5 text-sm">
      <span className="text-xs text-slate-400">{label}</span>
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 rounded-xl border border-white/10 bg-[#0a1030] px-3 py-2.5">
        <bdi dir="ltr" className="min-w-0 truncate text-start font-mono text-sm text-[#8fe0ff]">{value}</bdi>
        <button
          type="button"
          aria-label={tr(`نسخ ${label}`, `Copy ${label}`)}
          onClick={() => {
            void navigator.clipboard.writeText(value).then(() => {
              setCopied(true);
              setTimeout(() => setCopied(false), 1500);
            });
          }}
          className="inline-flex h-8 shrink-0 items-center gap-1 rounded-lg border border-white/10 px-2.5 text-xs hover:bg-white/[0.06]"
        >
          {copied ? <Check className="size-3.5 text-emerald-300" /> : <Copy className="size-3.5" />}
          {copied ? tr("تم النسخ", "Copied") : tr("نسخ", "Copy")}
        </button>
      </div>
    </div>
  );
}

function CreatorDashboard() {
  const { tr, pick, dir, lang, toggleLang } = usePrefs();
  const { session, loading } = useSession();
  const navigate = useNavigate();
  // undefined while loading; null when this account is not a creator.
  const [data, setData] = useState<MyDashboard | null | undefined>(undefined);
  const [failed, setFailed] = useState(false);
  const userId = session?.user.id;

  useEffect(() => {
    if (!loading && !session) void navigate({ to: "/login" });
  }, [loading, navigate, session]);

  const load = useCallback(() => {
    loadMyDashboard()
      .then((value) => {
        setData(value);
        setFailed(false);
      })
      .catch((cause: unknown) => {
        console.error("[creators] dashboard failed:", cause instanceof Error ? cause.message : cause);
        setFailed(true);
      });
  }, []);

  useEffect(() => {
    if (!userId) return;
    load();
    const timer = setInterval(load, 30000);
    return () => clearInterval(timer);
  }, [load, userId]);

  const signOut = async () => {
    await supabase?.auth.signOut();
    void navigate({ to: "/" });
  };
  const when = (iso: string) => new Date(iso).toLocaleDateString(lang === "ar" ? "ar-EG" : "en-GB", { dateStyle: "medium" });
  const screen = "grid min-h-screen place-items-center bg-[#050817] px-5 text-center text-white";

  if (loading || !session || (data === undefined && !failed)) {
    return <div className={`${screen} text-sm text-slate-400`}>{tr("جارٍ تحميل لوحة المسوّق...", "Loading the creator dashboard...")}</div>;
  }
  if (failed && !data) {
    return (
      <div className={screen}>
        <div>
          <p className="text-red-200">{tr("تعذّر تحميل اللوحة.", "Could not load the dashboard.")}</p>
          <button type="button" onClick={load} className="mt-4 rounded-xl bg-white/10 px-4 py-2 text-sm">{tr("إعادة المحاولة", "Retry")}</button>
        </div>
      </div>
    );
  }
  if (!data) {
    return (
      <div className={screen}>
        <div className="max-w-md">
          <LogoMark className="mx-auto size-12" />
          <h1 className="mt-4 text-xl font-bold">{tr("هذا الحساب غير مربوط بلوحة مسوّق", "This account is not linked to a creator dashboard")}</h1>
          <p className="mt-2 text-sm leading-relaxed text-slate-400">
            {tr("لو أنت مسوّق لدى AT_PLUS_1، افتح رابط الدعوة الذي أرسلته لك الإدارة وأنت داخل بهذا الحساب.", "If you are an AT_PLUS_1 creator, open the invite link the admin sent you while signed in to this account.")}
          </p>
          <Link to="/account" className="mt-5 inline-flex rounded-xl bg-white/10 px-4 py-2 text-sm">{tr("العودة إلى حسابي", "Back to my account")}</Link>
        </div>
      </div>
    );
  }

  const c = data.creator;
  const cards = [
    [tr("إجمالي الزيارات", "Total visits"), data.totals.visits, Eye, "from-[#39d0ff]/25"],
    [tr("طلبات العملاء", "Customer requests"), data.totals.requests, ClipboardList, "from-[#7b61ff]/25"],
    [tr("العملاء المسجلون", "Registered customers"), data.totals.registered, UserCheck, "from-[#39d0ff]/25"],
    [tr("العملاء المدفوعون", "Paying customers"), data.totals.paid, Wallet, "from-[#7b61ff]/25"],
  ] as const;
  const series = data.series.map((p) => ({ ...p, day: p.day.slice(5) }));
  const tone = (state: string) => (state === "confirmed" || state === "completed" ? "bg-emerald-400/10 text-emerald-200" : state === "pending" || state === "under_review" || state === "in_progress" ? "bg-amber-400/10 text-amber-200" : state === "rejected" || state === "refunded" ? "bg-red-400/10 text-red-200" : "bg-white/[0.06] text-slate-300");

  return (
    <div className="min-h-screen bg-[#050817] bg-[radial-gradient(ellipse_at_top,rgba(57,208,255,0.12),transparent_55%),radial-gradient(ellipse_at_bottom_left,rgba(123,97,255,0.14),transparent_50%)] text-white">
      <header className="sticky top-0 z-30 border-b border-[#1c2a66]/70 bg-[#050817]/85 backdrop-blur-xl">
        <div className="mx-auto grid max-w-6xl grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 py-3 sm:px-6">
          <Link to="/" className="flex min-w-0 items-center gap-3" dir="ltr">
            <LogoMark className="size-9 shrink-0" />
            <span className="min-w-0 truncate text-base font-extrabold sm:text-lg">AT_PLUS_1 <span className="font-normal text-slate-400">|</span> <span className="bg-linear-to-r from-[#39d0ff] to-[#9b8cff] bg-clip-text text-transparent">Creator Analytics</span></span>
          </Link>
          <div className="flex shrink-0 items-center gap-2">
            <button type="button" onClick={toggleLang} aria-label={tr("تغيير اللغة", "Change language")} className="inline-flex h-10 items-center gap-2 rounded-xl px-2.5 text-sm text-slate-200 hover:bg-white/[0.05]">
              <Globe className="size-4" />
              <span className="hidden sm:inline">{lang === "ar" ? "English" : "العربية"}</span>
            </button>
            <button type="button" onClick={() => void signOut()} className="inline-flex h-10 items-center gap-2 rounded-xl border border-white/10 px-3 text-sm hover:bg-white/[0.05]">
              <LogOut className="size-4" />
              <span className="hidden sm:inline">{tr("تسجيل الخروج", "Sign out")}</span>
            </button>
          </div>
        </div>
      </header>

      <main dir={dir} className="mx-auto grid max-w-6xl gap-5 px-4 py-6 sm:px-6">
        <div>
          <h1 className="text-2xl font-extrabold sm:text-3xl">{tr(`أهلًا ${c.name}`, `Welcome, ${c.name}`)}</h1>
          <p className="mt-1 text-sm text-slate-400">
            {pick(PLATFORM_LABELS[c.platform] ?? { ar: c.platform, en: c.platform })} · {tr(`خصم عملائك ${Number(c.discount_percent)}%`, `Your customers get ${Number(c.discount_percent)}% off`)}
          </p>
        </div>

        {c.status !== "active" ? (
          <p role="alert" className="rounded-2xl border border-amber-300/30 bg-amber-300/[0.06] p-4 text-sm text-amber-100">
            {tr("حسابك كمسوّق موقوف حاليًا. أرقامك السابقة محفوظة، وتواصل مع الإدارة لإعادة التفعيل.", "Your creator account is currently suspended. Your earlier numbers are kept; contact the admin to reactivate it.")}
          </p>
        ) : null}

        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {cards.map(([label, value, Icon, glow]) => (
            <div key={label} className={`${glass} bg-linear-to-br ${glow} to-transparent`}>
              <Icon className="size-5 text-[#8fe0ff]" aria-hidden />
              <div className="mt-3 text-3xl font-extrabold">{num(value)}</div>
              <div className="mt-1 text-xs text-slate-300">{label}</div>
            </div>
          ))}
        </div>

        <section className={`${glass} grid gap-3 md:grid-cols-2`}>
          <div>
            <CopyField label={tr("كود الخصم", "Discount code")} value={c.discount_code} />
            {!c.code_active ? <p className="mt-1.5 text-xs text-amber-200">{tr("الكود معطّل حاليًا.", "The code is currently off.")}</p> : null}
          </div>
          <div>
            <CopyField label={tr("رابط الإحالة", "Referral link")} value={referralLink(window.location.origin, c.ref_code)} />
            {!c.link_active ? <p className="mt-1.5 text-xs text-amber-200">{tr("الرابط معطّل حاليًا.", "The link is currently off.")}</p> : null}
          </div>
        </section>

        <section className={glass}>
          <h2 className="text-lg font-bold">{tr("آخر 30 يومًا", "Last 30 days")}</h2>
          <div className="mt-3 h-72" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={series}>
                <defs>
                  <linearGradient id="crVisits" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#39d0ff" stopOpacity={0.45} /><stop offset="100%" stopColor="#39d0ff" stopOpacity={0} /></linearGradient>
                  <linearGradient id="crReg" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#7b61ff" stopOpacity={0.45} /><stop offset="100%" stopColor="#7b61ff" stopOpacity={0} /></linearGradient>
                </defs>
                <CartesianGrid stroke="#ffffff10" vertical={false} />
                <XAxis dataKey="day" tick={{ fill: "#94a3b8", fontSize: 11 }} minTickGap={24} />
                <YAxis allowDecimals={false} tick={{ fill: "#94a3b8", fontSize: 11 }} />
                <Tooltip contentStyle={tooltipStyle} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Area type="monotone" dataKey="visits" name={tr("زيارات", "Visits")} stroke="#39d0ff" strokeWidth={2} fill="url(#crVisits)" />
                <Area type="monotone" dataKey="registered" name={tr("تسجيلات", "Sign-ups")} stroke="#7b61ff" strokeWidth={2} fill="url(#crReg)" />
                <Area type="monotone" dataKey="paid" name={tr("مدفوعون", "Paying")} stroke="#34d399" strokeWidth={2} fill="transparent" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className={glass}>
          <h2 className="text-lg font-bold">{tr("العملاء", "Customers")} <span className="text-sm font-normal text-slate-500">({data.customers.length})</span></h2>
          {data.customers.length ? (
            <div className="mt-3 overflow-x-auto">
              <table className="w-full min-w-[640px] text-sm">
                <thead>
                  <tr className="text-xs text-slate-400">
                    <th className="px-3 py-2 text-start font-medium">{tr("المعرّف", "ID")}</th>
                    <th className="px-3 py-2 text-start font-medium">{tr("تاريخ التسجيل", "Registered")}</th>
                    <th className="px-3 py-2 text-start font-medium">{tr("حالة العميل", "Customer")}</th>
                    <th className="px-3 py-2 text-start font-medium">{tr("حالة الطلب", "Request")}</th>
                    <th className="px-3 py-2 text-start font-medium">{tr("حالة الدفع", "Payment")}</th>
                  </tr>
                </thead>
                <tbody>
                  {data.customers.map((row) => (
                    <tr key={row.ref} className="border-t border-white/[0.06]">
                      <td className="px-3 py-2.5"><bdi className="font-mono text-xs text-[#8fe0ff]">{row.ref}</bdi></td>
                      <td className="px-3 py-2.5 text-slate-300">{when(row.registered_at)}</td>
                      <td className="px-3 py-2.5">{row.client_status === "active" ? tr("نشط", "Active") : tr("موقوف", "Suspended")}</td>
                      <td className="px-3 py-2.5"><span className={`rounded-full px-2.5 py-1 text-xs whitespace-nowrap ${tone(row.request_status)}`}>{pick(REQUEST_STATE_LABELS[row.request_status] ?? REQUEST_STATE_LABELS.none)}</span></td>
                      <td className="px-3 py-2.5"><span className={`rounded-full px-2.5 py-1 text-xs whitespace-nowrap ${tone(row.payment_status)}`}>{pick(PAYMENT_STATE_LABELS[row.payment_status] ?? PAYMENT_STATE_LABELS.unpaid)}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="mt-3 rounded-xl bg-white/[0.03] p-5 text-sm text-slate-400">{tr("لا يوجد عملاء بعد. شارك رابطك أو كودك لتبدأ.", "No customers yet. Share your link or code to get started.")}</p>
          )}
        </section>
      </main>
    </div>
  );
}
