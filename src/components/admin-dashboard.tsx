import {
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  BarChart3,
  Bot,
  CheckCircle2,
  CircleDollarSign,
  Clock,
  FolderOpen,
  Loader2,
  PieChart as PieIcon,
  Rocket,
  Sparkles,
  Star,
  TrendingUp,
  Trophy,
  Users,
  Zap,
} from "lucide-react";
import { useMemo, useState, type ReactNode } from "react";
import ReactMarkdown from "react-markdown";
import { Area, AreaChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import banner from "@/assets/admin-banner.jpg.asset.json";
import type { AdminData } from "@/lib/admin-data";
import { dashboardStats, requestSeries, siteTypeBreakdown, type Range } from "@/lib/admin-stats";
import { summarizeUsage, type UsageRow } from "@/lib/ai-admin";
import { askAssistant, AssistantError } from "@/lib/assistant";
import { usePrefs } from "@/lib/preferences";
import { statusLabel } from "@/lib/status";

export const panel =
  "rounded-2xl border border-[#2a3a78]/60 bg-linear-to-b from-[#0d1330]/90 to-[#090d22]/90 shadow-[0_0_24px_-12px_rgba(84,191,255,0.45)]";
const PIE_COLORS = ["#3b9dff", "#8b5cf6", "#22d3ee", "#f59e0b", "#34d399", "#f472b6"];
const STATUS_TONE: Record<string, string> = {
  new: "bg-[#6d4cff]/25 text-[#c9bcff] border-[#6d4cff]/50",
  under_review: "bg-amber-500/20 text-amber-200 border-amber-500/40",
  quoted: "bg-sky-500/20 text-sky-200 border-sky-500/40",
  approved: "bg-emerald-500/20 text-emerald-200 border-emerald-500/40",
  converted: "bg-emerald-500/20 text-emerald-200 border-emerald-500/40",
  rejected: "bg-red-500/20 text-red-200 border-red-500/40",
};

export function useNumbers() {
  const { lang } = usePrefs();
  const locale = lang === "ar" ? "ar-EG-u-nu-latn" : "en";
  return {
    locale,
    num: (value: number) => value.toLocaleString(locale, { maximumFractionDigits: 1 }),
    money: (value: number, currency: string) =>
      `${value.toLocaleString(locale, { maximumFractionDigits: 0 })} ${lang === "ar" && currency === "EGP" ? "ج.م" : currency}`,
  };
}

function PanelTitle({ icon, title, action }: { icon: ReactNode; title: string; action?: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <h2 className="flex min-w-0 items-center gap-2 text-base font-bold">
        <span className="shrink-0 text-[#4fc3ff]">{icon}</span>
        <span className="truncate">{title}</span>
      </h2>
      {action}
    </div>
  );
}

function ViewAll({ onClick }: { onClick: () => void }) {
  const { tr, dir } = usePrefs();
  const Arrow = dir === "rtl" ? ArrowLeft : ArrowRight;
  return (
    <button onClick={onClick} className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-[#2a3a78] bg-[#111a3f] px-3 py-1.5 text-xs text-slate-200 hover:border-[#4fc3ff]/60">
      {tr("عرض الكل", "View all")}
      <Arrow className="size-3.5" />
    </button>
  );
}

export function AdminDashboardHome({
  data,
  usage,
  token,
  setActive,
}: {
  data: AdminData;
  usage: UsageRow[];
  token: string;
  setActive: (value: string) => void;
}) {
  const { tr, pick, lang } = usePrefs();
  const { locale, num, money } = useNumbers();
  const [range, setRange] = useState<Range>("year");
  const now = useMemo(() => new Date(), [data]);
  const stats = useMemo(() => dashboardStats(data, now), [data, now]);
  const series = useMemo(() => requestSeries(data.requests.map((r) => r.created_at), range, now, locale), [data, range, now, locale]);
  const types = useMemo(() => siteTypeBreakdown(data.requests), [data]);
  const today = useMemo(() => summarizeUsage(usage, new Date(now.getFullYear(), now.getMonth(), now.getDate()).toISOString()), [usage, now]);
  const revenue = stats.revenue[0];
  const revenueNew = stats.revenueNew[0];
  const thisMonth = tr("هذا الشهر", "this month");

  const cards = [
    { label: tr("إجمالي العملاء", "Total clients"), value: num(stats.clients), delta: `+${num(stats.clientsNew)} ${thisMonth}`, icon: <Users className="size-9 text-[#4fa8ff]" />, glow: "from-[#10224f]", to: "clients" },
    { label: tr("إجمالي الطلبات", "Total requests"), value: num(stats.requests), delta: `+${num(stats.requestsNew)} ${thisMonth}`, icon: <FolderOpen className="size-9 text-amber-400" />, glow: "from-[#2b2133]", to: "requests" },
    { label: tr("المشروعات النشطة", "Active projects"), value: num(stats.activeProjects), delta: `+${num(stats.activeNew)} ${thisMonth}`, icon: <Rocket className="size-9 text-[#a78bfa]" />, glow: "from-[#231a4d]", to: "projects" },
    { label: tr("المشروعات المكتملة", "Completed projects"), value: num(stats.doneProjects), delta: tr("تم تسليمها", "delivered"), icon: <CheckCircle2 className="size-9 text-emerald-400" />, glow: "from-[#0e3338]", to: "projects" },
    { label: tr("إجمالي الإيرادات", "Total revenue"), value: money(revenue?.total ?? 0, revenue?.currency ?? "EGP"), delta: `+${money(revenueNew?.total ?? 0, revenueNew?.currency ?? revenue?.currency ?? "EGP")} ${thisMonth}`, icon: <CircleDollarSign className="size-9 text-amber-400" />, glow: "from-[#2a1f45]", to: "finance" },
  ];

  const ranges: [Range, string][] = [
    ["day", tr("اليوم", "Day")],
    ["week", tr("الأسبوع", "Week")],
    ["month", tr("الشهر", "Month")],
    ["year", tr("السنة", "Year")],
  ];
  const tiles = [
    { label: tr("إجمالي الإيرادات", "Total revenue"), value: money(revenue?.total ?? 0, revenue?.currency ?? "EGP"), icon: <CircleDollarSign className="size-6" />, tone: "from-[#b7791f]/50 to-[#5a3a0d]/40 border-amber-500/40" },
    { label: tr("تقييم العملاء", "Client rating"), value: stats.avgRating === null ? "—" : `${num(stats.avgRating)}★`, icon: <Star className="size-6" />, tone: "from-emerald-600/50 to-emerald-900/40 border-emerald-500/40" },
    { label: tr("متوسط مدة التنفيذ", "Avg. delivery time"), value: stats.avgDays === null ? "—" : `${num(stats.avgDays)} ${tr("يوم", "d")}`, icon: <Clock className="size-6" />, tone: "from-sky-600/50 to-sky-900/40 border-sky-500/40" },
    { label: tr("نمو الطلبات عن الشهر الماضي", "Request growth vs last month"), value: stats.requestsGrowth === null ? "—" : `${stats.requestsGrowth > 0 ? "+" : ""}${stats.requestsGrowth}%`, icon: <TrendingUp className="size-6" />, tone: "from-violet-600/50 to-violet-900/40 border-violet-500/40" },
  ];
  const progress = stats.avgProgress ?? 0;

  return (
    <div className="mx-auto grid max-w-[1700px] gap-4">
      <section className="relative isolate overflow-hidden rounded-2xl border border-[#3b6cff]/50 shadow-[0_0_40px_-14px_rgba(84,191,255,0.7)]">
        <img src={banner.url} alt="" width={1904} height={816} className="absolute inset-0 -z-10 size-full object-cover" />
        <div className="absolute inset-0 -z-10 bg-[#050817]/45" />
        <div className="grid min-h-[170px] place-items-center px-5 py-7 text-center">
          <div>
            <h1 dir="ltr" className="bg-linear-to-r from-[#39d0ff] to-[#4f8dff] bg-clip-text text-2xl font-extrabold text-transparent sm:text-4xl">
              AT_PLUS_1 Command Center
            </h1>
            <p dir="ltr" className="mt-1 text-base font-bold sm:text-xl">Manage. Build. Deliver.</p>
            <p className="mt-3 text-sm text-slate-200">
              {tr("منصة احترافية لإدارة طلبات تصميم وبرمجة المواقع الإلكترونية", "A professional platform for managing website design and development requests")}
            </p>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
        {cards.map((c) => (
          <button key={c.label} onClick={() => setActive(c.to)} className={`${panel} flex items-center justify-between gap-3 bg-linear-to-br ${c.glow} to-[#090d22] p-4 text-start transition hover:border-[#4fc3ff]/70 last:col-span-2 md:last:col-span-1`}>
            <div className="min-w-0">
              <div className="truncate text-2xl font-extrabold sm:text-[28px]">{c.value}</div>
              <div className="mt-1 text-sm text-slate-200">{c.label}</div>
              <div className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-emerald-400">
                <ArrowUp className="size-3.5" />
                {c.delta}
              </div>
            </div>
            <span className="shrink-0">{c.icon}</span>
          </button>
        ))}
      </div>

      <div className="grid gap-4 xl:grid-cols-[1fr_1.05fr_1.35fr]">
        <section className={`${panel} p-4`}>
          <PanelTitle icon={<Zap className="size-5 text-amber-400" />} title={tr("آخر الطلبات", "Latest requests")} action={<ViewAll onClick={() => setActive("requests")} />} />
          <div className="mt-3 divide-y divide-white/[0.06]">
            {data.requests.length ? (
              data.requests.slice(0, 5).map((r) => (
                <button key={r.id} onClick={() => setActive("requests")} className="grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-3 text-start">
                  <div className="min-w-0">
                    <div className="truncate text-sm font-bold"><bdi>{r.request_number}</bdi></div>
                    <div className="mt-0.5 truncate text-xs text-slate-400">{pick(statusLabel(r.site_type))} · {r.title}</div>
                  </div>
                  <span className={`shrink-0 rounded-lg border px-2.5 py-1 text-xs font-bold ${STATUS_TONE[r.status ?? "new"] ?? STATUS_TONE["new"]}`}>
                    {pick(statusLabel(r.status ?? "new"))}
                  </span>
                </button>
              ))
            ) : (
              <p className="py-6 text-sm text-slate-400">{tr("لا توجد طلبات حتى الآن.", "No requests yet.")}</p>
            )}
          </div>
        </section>

        <section className={`${panel} p-4`}>
          <PanelTitle icon={<PieIcon className="size-5" />} title={tr("توزيع الطلبات حسب نوع الموقع", "Requests by site type")} />
          {types.length ? (
            <div className="mt-3 grid grid-cols-[140px_minmax(0,1fr)] items-center gap-3">
              <div className="relative h-[150px]" dir="ltr">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={types} dataKey="count" nameKey="type" innerRadius={46} outerRadius={70} paddingAngle={2} stroke="none">
                      {types.map((t, i) => (
                        <Cell key={t.type} fill={PIE_COLORS[i % PIE_COLORS.length] ?? "#3b9dff"} />
                      ))}
                    </Pie>
                  </PieChart>
                </ResponsiveContainer>
                <div className="pointer-events-none absolute inset-0 grid place-items-center text-center">
                  <div>
                    <div className="text-xl font-extrabold">{num(stats.requests)}</div>
                    <div className="text-[11px] text-slate-400">{tr("طلب", "requests")}</div>
                  </div>
                </div>
              </div>
              <ul className="grid gap-2.5 text-sm">
                {types.map((t, i) => (
                  <li key={t.type} className="flex items-center gap-2">
                    <span className="size-3 shrink-0 rounded-full" style={{ background: PIE_COLORS[i % PIE_COLORS.length] }} />
                    <span className="min-w-0 flex-1 truncate">{pick(statusLabel(t.type))}</span>
                    <span className="text-slate-400">{num(t.count)}</span>
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <p className="py-6 text-sm text-slate-400">{tr("لا توجد طلبات حتى الآن.", "No requests yet.")}</p>
          )}
        </section>

        <section className={`${panel} p-4`}>
          <PanelTitle
            icon={<BarChart3 className="size-5" />}
            title={tr("نمو الطلبات", "Request growth")}
            action={
              <div className="flex shrink-0 gap-1 rounded-lg bg-[#0c1230] p-1">
                {ranges.map(([key, label]) => (
                  <button key={key} onClick={() => setRange(key)} aria-pressed={range === key} className={`rounded-md px-2.5 py-1 text-xs ${range === key ? "bg-[#22c3ee] font-bold text-[#04121f]" : "text-slate-300 hover:text-white"}`}>
                    {label}
                  </button>
                ))}
              </div>
            }
          />
          <div className="mt-3 h-[200px]" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={series} margin={{ top: 8, right: 8, left: -22, bottom: 0 }}>
                <defs>
                  <linearGradient id="reqFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0" stopColor="#22d3ee" stopOpacity={0.55} />
                    <stop offset="1" stopColor="#22d3ee" stopOpacity={0.03} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="rgba(255,255,255,0.06)" vertical={false} />
                <XAxis dataKey="label" tick={{ fill: "#94a3b8", fontSize: 11 }} tickLine={false} axisLine={false} interval="preserveStartEnd" minTickGap={14} />
                <YAxis allowDecimals={false} tick={{ fill: "#94a3b8", fontSize: 11 }} tickLine={false} axisLine={false} />
                <Tooltip
                  cursor={{ stroke: "#22d3ee", strokeOpacity: 0.3 }}
                  contentStyle={{ background: "#0b1230", border: "1px solid #22d3ee", borderRadius: 10, color: "#fff", fontSize: 12 }}
                  formatter={(value) => [`${String(value)} ${lang === "ar" ? "طلب" : "requests"}`, ""]}
                  separator=""
                />
                <Area type="monotone" dataKey="count" stroke="#22d3ee" strokeWidth={2.5} fill="url(#reqFill)" dot={{ r: 3, fill: "#fff", stroke: "#22d3ee" }} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.2fr_1.3fr_1fr]">
        <AiBrief token={token} repliesToday={today.replies} setActive={setActive} />

        <section className={`${panel} p-4`}>
          <PanelTitle icon={<BarChart3 className="size-5" />} title={tr("إحصائيات سريعة", "Quick stats")} />
          <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {tiles.map((t) => (
              <div key={t.label} className={`grid place-items-center gap-1.5 rounded-xl border bg-linear-to-b ${t.tone} px-2 py-4 text-center`}>
                {t.icon}
                <div className="text-lg font-extrabold">{t.value}</div>
                <div className="text-[11px] leading-4 text-slate-200">{t.label}</div>
              </div>
            ))}
          </div>
        </section>

        <section className={`${panel} p-4`}>
          <PanelTitle icon={<Trophy className="size-5 text-amber-400" />} title={tr("مؤشر إنجاز المشروعات", "Project progress")} />
          <div className="mt-3 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4">
            <ul className="grid gap-2.5 text-sm">
              <li className="flex items-center gap-2"><span className="size-3 rounded-full bg-emerald-400" />{num(stats.doneProjects)} {tr("مشروعات مكتملة", "completed")}</li>
              <li className="flex items-center gap-2"><span className="size-3 rounded-full bg-[#5b7bff]" />{num(stats.runningProjects)} {tr("قيد التنفيذ", "in progress")}</li>
              <li className="flex items-center gap-2"><span className="size-3 rounded-full bg-red-400" />{num(stats.waitingProjects)} {tr("لم تبدأ بعد", "not started")}</li>
            </ul>
            <div className="relative grid size-[112px] place-items-center rounded-full" style={{ background: `conic-gradient(#22d3ee ${progress * 3.6}deg, #16204a 0deg)` }}>
              <div className="grid size-[90px] place-items-center rounded-full bg-[#0a0f27] text-center">
                <div>
                  <div className="text-xl font-extrabold">{stats.avgProgress === null ? "—" : `${progress}%`}</div>
                  <div className="text-[10px] text-slate-400">{tr("متوسط التقدّم", "avg. progress")}</div>
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}

/** Asks the site's assistant, in admin mode, for a short briefing on what needs attention. */
function AiBrief({ token, repliesToday, setActive }: { token: string; repliesToday: number; setActive: (value: string) => void }) {
  const { tr, lang } = usePrefs();
  const [busy, setBusy] = useState(false);
  const [reply, setReply] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const ask = async () => {
    setBusy(true);
    setError(null);
    try {
      const answer = await askAssistant({
        token,
        mode: "admin",
        lang,
        conversationId: null,
        message: tr(
          "أعطني ملخصًا قصيرًا في نقاط عن حالة العمل الآن: الطلبات الجديدة، المشروعات الجارية، وما يحتاج تصرفًا مني اليوم.",
          "Give me a short bullet summary of the business right now: new requests, running projects and what needs my action today.",
        ),
      });
      setReply(answer.reply);
    } catch (cause) {
      const kind = cause instanceof AssistantError ? cause.kind : "server";
      setError(
        kind === "limit"
          ? tr("وصلت للحد اليومي لرسائل المساعد.", "You reached today's assistant limit.")
          : kind === "disabled"
            ? tr("المساعد متوقف من إعداداته.", "The assistant is switched off in its settings.")
            : tr("المساعد لم يرد. راجع حالة الاتصال من «المساعد الذكي».", "The assistant did not answer. Check its connection under “AI assistant”."),
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className={`${panel} p-4`}>
      <PanelTitle icon={<Sparkles className="size-5 text-amber-300" />} title={tr("ملخص المساعد الذكي", "AI assistant briefing")} action={<ViewAll onClick={() => setActive("ai")} />} />
      <div className="mt-3 rounded-xl border border-[#2a3a78]/60 bg-[#0b1130] p-4">
        {reply ? (
          <div className="prose prose-sm prose-invert max-h-56 max-w-none overflow-y-auto text-sm leading-7 text-slate-100">
            <ReactMarkdown>{reply}</ReactMarkdown>
          </div>
        ) : (
          <div className="flex items-start gap-3">
            <Bot className="mt-0.5 size-9 shrink-0 text-[#4fc3ff]" />
            <p className="text-sm leading-6 text-slate-300">
              {tr("اطلب من المساعد ملخصًا فوريًا لحالة الطلبات والمشروعات وما يحتاج تصرفًا منك.", "Ask the assistant for an instant summary of requests, projects and what needs your action.")}
              <span className="mt-1 block text-xs text-slate-500">{tr(`ردود المساعد اليوم: ${repliesToday}`, `Assistant replies today: ${repliesToday}`)}</span>
            </p>
          </div>
        )}
        {error ? <p role="alert" className="mt-3 text-xs text-red-300">{error}</p> : null}
        <button onClick={() => void ask()} disabled={busy} className="mt-4 inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-linear-to-l from-[#2b8cff] to-[#22c3ee] text-sm font-bold text-white disabled:opacity-60">
          {busy ? <Loader2 className="size-4 animate-spin" /> : <Sparkles className="size-4" />}
          {reply ? tr("تحديث الملخص", "Refresh briefing") : tr("اطلب ملخص اليوم", "Get today's briefing")}
        </button>
      </div>
    </section>
  );
}
