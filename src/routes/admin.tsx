import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import {
  Bell,
  Bot,
  ChevronDown,
  CircleDollarSign,
  ClipboardList,
  Coins,
  Globe,
  Headset,
  Home,
  Inbox,
  Layers,
  Megaphone,
  LogOut,
  Menu,
  MessageCircle,
  Gift,
  Package,
  Search,
  ShieldCheck,
  Star,
  Users,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { AdminAi } from "@/components/admin-ai";
import { AdminContent } from "@/components/admin-content";
import { AdminCreators } from "@/components/admin-creators";
import { AdminPackages } from "@/components/admin-packages";
import { AdminPoints } from "@/components/admin-points";
import { AdminReferrals } from "@/components/admin-referrals";
import { AdminDashboardHome } from "@/components/admin-dashboard";
import {
  AdminClients,
  AdminFinance,
  AdminInbox,
  AdminMessages,
  AdminProjects,
  AdminRequests,
  AdminReviews,
  AdminSupport,
} from "@/components/admin-sections";
import { LogoMark } from "@/components/logo";
import { buildThreads, isAdminAccount, loadAdminData, subscribeToAdminData, type AdminData } from "@/lib/admin-data";
import { attentionItems, searchAdminData } from "@/lib/admin-stats";
import { loadUsage, summarizeUsage, type UsageRow } from "@/lib/ai-admin";
import { useSession } from "@/lib/auth";
import { usePrefs } from "@/lib/preferences";
import { seo } from "@/lib/seo";
import { supabase } from "@/lib/supabase";

export const Route = createFileRoute("/admin")({
  head: () => ({ meta: seo("لوحة الإدارة", "مركز إدارة AT_PLUS_1 للعملاء والمشروعات والطلبات.") }),
  component: AdminDashboard,
});

const adminNav = [
  ["overview", "لوحة التحكم", "Dashboard", Home],
  ["requests", "إدارة الطلبات", "Requests", ClipboardList],
  ["projects", "إدارة المشروعات", "Projects", Layers],
  ["clients", "إدارة العملاء", "Clients", Users],
  ["content", "الخدمات ومعرض الأعمال", "Services & portfolio", Layers],
  ["packages", "إدارة باقات المواقع", "Website Packages Management", Package],
  ["points", "إدارة AT_POINT", "AT_POINT Management", Coins],
  ["creators", "إدارة المسوّقين", "Creator Management", Megaphone],
  ["referrals", "إدارة الإحالات", "Referral Management", Gift],
  ["finance", "المدفوعات والفواتير", "Payments & invoices", CircleDollarSign],
  ["messages", "المحادثات", "Messages", MessageCircle],
  ["support", "الدعم الفني", "Support", Headset],
  ["reviews", "التقييمات", "Reviews", Star],
  ["inbox", "رسائل التواصل", "Contact messages", Inbox],
  ["ai", "المساعد الذكي", "AI assistant", Bot],
] as const;

function useOnline() {
  const [online, setOnline] = useState(true);
  useEffect(() => {
    const update = () => setOnline(navigator.onLine);
    update();
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  }, []);
  return online;
}

function AdminDashboard() {
  const navigate = useNavigate();
  const { tr, dir, lang, toggleLang } = usePrefs();
  const { session, loading } = useSession();
  const online = useOnline();
  const [active, setActive] = useState("overview");
  const [mobileOpen, setMobileOpen] = useState(false);
  const [popup, setPopup] = useState<"bell" | "search" | null>(null);
  const [query, setQuery] = useState("");
  // null while checking; the database, not this page, decides who is an admin.
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);
  const [dashboard, setDashboard] = useState<AdminData | null>(null);
  const [usage, setUsage] = useState<UsageRow[]>([]);
  const [dataError, setDataError] = useState(false);
  const userId = session?.user.id;
  const activeItem = adminNav.find((item) => item[0] === active);
  const title = activeItem ? tr(activeItem[1], activeItem[2]) : "";
  const profile = dashboard?.clients.find((c) => c.id === userId);
  const displayName =
    profile?.full_name ||
    (typeof session?.user.user_metadata["full_name"] === "string" ? session.user.user_metadata["full_name"] : (session?.user.email ?? ""));
  const avatarInitial = displayName.trim().charAt(0).toUpperCase();

  useEffect(() => {
    if (!loading && !session) void navigate({ to: "/login" });
  }, [loading, navigate, session]);

  const reloadUsage = useCallback(() => {
    loadUsage(7)
      .then(setUsage)
      .catch((error: unknown) => console.error("[admin portal] failed to load assistant usage", error));
  }, []);

  const refresh = useCallback(async () => {
    if (!userId) return;
    try {
      const admin = await isAdminAccount(userId);
      setIsAdmin(admin);
      if (admin) setDashboard(await loadAdminData());
      setDataError(false);
    } catch (error) {
      console.error("[admin portal] failed to load dashboard", error);
      setDataError(true);
    }
  }, [userId]);

  useEffect(() => {
    if (!userId) return;
    void refresh();
  }, [refresh, userId]);

  useEffect(() => {
    if (!isAdmin) return;
    reloadUsage();
    try {
      return subscribeToAdminData(() => void refresh());
    } catch (error) {
      console.error("[admin portal] failed to subscribe to live updates", error);
      return undefined;
    }
  }, [isAdmin, refresh, reloadUsage]);

  const unread = useMemo(() => (dashboard ? buildThreads(dashboard).reduce((sum, t) => sum + t.unread, 0) : 0), [dashboard]);
  const attention = useMemo(() => (dashboard ? attentionItems(dashboard, unread) : []), [dashboard, unread]);
  const attentionCount = attention.reduce((sum, item) => sum + item.count, 0);
  const hits = useMemo(() => (dashboard ? searchAdminData(dashboard, query) : []), [dashboard, query]);
  const repliesToday = useMemo(() => {
    const now = new Date();
    return summarizeUsage(usage, new Date(now.getFullYear(), now.getMonth(), now.getDate()).toISOString()).replies;
  }, [usage]);

  const signOut = async () => {
    await supabase?.auth.signOut();
    void navigate({ to: "/" });
  };
  const go = (section: string) => {
    setActive(section);
    setPopup(null);
    setMobileOpen(false);
  };

  const screen = "grid min-h-screen place-items-center bg-[#050817] px-5 text-center";
  if (loading || !session) {
    return <div className={`${screen} text-sm text-slate-400`}>{tr("جارٍ التحقق من الحساب...", "Checking your account...")}</div>;
  }
  if (dataError && !dashboard) {
    return (
      <div className={`${screen} text-red-200`}>
        <div>
          <p>{tr("تعذّر تحميل بيانات الإدارة.", "Could not load the admin data.")}</p>
          <button onClick={() => void refresh()} className="mt-4 rounded-lg bg-white/10 px-3 py-2">
            {tr("إعادة المحاولة", "Retry")}
          </button>
        </div>
      </div>
    );
  }
  if (isAdmin === false) {
    return (
      <div className={`${screen} text-white`}>
        <div>
          <ShieldCheck className="mx-auto size-10 text-[#75daf8]" />
          <h1 className="mt-4 text-xl font-bold">
            {tr("هذا الحساب غير مصرح له بدخول لوحة الإدارة", "This account is not allowed into the admin panel")}
          </h1>
          <Link to="/account" className="mt-5 inline-flex rounded-xl bg-white/10 px-4 py-2 text-sm">
            {tr("العودة إلى حسابي", "Back to my account")}
          </Link>
        </div>
      </div>
    );
  }
  if (!dashboard) {
    return <div className={`${screen} text-sm text-slate-400`}>{tr("جارٍ تحميل لوحة الإدارة...", "Loading the admin panel...")}</div>;
  }
  const props = { data: dashboard, adminId: session.user.id, refresh: () => void refresh() };
  const sidebar = <AdminSidebar active={active} setActive={go} onSignOut={signOut} unread={unread} repliesToday={repliesToday} />;
  const popupPanel = "absolute top-full z-50 mt-2 rounded-xl border border-[#2a3a78] bg-[#0b1130] p-2 shadow-2xl";

  return (
    <div className="min-h-screen bg-[#050817] text-white">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[250px] flex-col border-r border-[#1c2a66]/70 bg-linear-to-b from-[#080d26] to-[#050817] px-3 pt-5 pb-20 lg:flex">
        {sidebar}
      </aside>
      {mobileOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button className="absolute inset-0 bg-black/65" onClick={() => setMobileOpen(false)} aria-label={tr("إغلاق القائمة", "Close menu")} />
          <aside className="absolute inset-y-0 left-0 flex w-[280px] max-w-[86vw] flex-col border-r border-[#1c2a66] bg-[#080d26] px-3 pt-5 pb-20">{sidebar}</aside>
        </div>
      ) : null}
      {popup ? <button className="fixed inset-0 z-20 cursor-default" onClick={() => setPopup(null)} aria-label={tr("إغلاق", "Close")} /> : null}

      <main className="flex min-h-screen flex-col lg:ml-[250px]">
        <header dir="ltr" className="sticky top-0 z-30 flex h-[72px] items-center gap-3 border-b border-[#1c2a66]/70 bg-[#050817]/90 px-4 backdrop-blur-xl sm:px-6">
          <button className="grid size-10 shrink-0 place-items-center rounded-xl border border-white/10 lg:hidden" onClick={() => setMobileOpen(true)} aria-label={tr("فتح القائمة", "Open menu")}>
            <Menu className="size-5" />
          </button>
          <button onClick={toggleLang} className="hidden shrink-0 items-center gap-2 rounded-xl px-2 py-2 text-sm text-slate-200 hover:bg-white/[0.05] sm:inline-flex" aria-label={tr("تغيير اللغة", "Change language")}>
            <Globe className="size-5" />
            {lang === "ar" ? "العربية" : "English"}
            <ChevronDown className="size-3.5" />
          </button>

          <div dir={dir} className="relative z-30 min-w-0 flex-1 lg:mx-4">
            <label className="flex h-11 items-center gap-2 rounded-xl border border-[#24347a] bg-[#0a1030] px-3 focus-within:border-[#4fc3ff]/70">
              <Search className="size-4 shrink-0 text-slate-400" />
              <input
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setPopup("search");
                }}
                onFocus={() => setPopup("search")}
                placeholder={tr("البحث في الطلبات والمشروعات والعملاء...", "Search requests, projects and clients...")}
                aria-label={tr("بحث", "Search")}
                className="h-full min-w-0 flex-1 bg-transparent text-sm outline-hidden placeholder:text-slate-500"
              />
            </label>
            {popup === "search" && query.trim().length >= 2 ? (
              <div className={`${popupPanel} inset-x-0`}>
                {hits.length ? (
                  hits.map((hit, i) => {
                    const item = adminNav.find((n) => n[0] === hit.section);
                    return (
                      <button key={`${hit.section}-${i}`} onClick={() => go(hit.section)} className="flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-start text-sm hover:bg-white/[0.05]">
                        <span className="min-w-0 truncate">{hit.title} <bdi className="text-xs text-slate-500">{hit.hint}</bdi></span>
                        <span className="shrink-0 text-xs text-[#7fd6ff]">{item ? tr(item[1], item[2]) : ""}</span>
                      </button>
                    );
                  })
                ) : (
                  <p className="px-3 py-2 text-sm text-slate-400">{tr("لا توجد نتائج.", "No results.")}</p>
                )}
              </div>
            ) : null}
          </div>

          <div dir={dir} className="relative z-30 shrink-0">
            <button onClick={() => setPopup(popup === "bell" ? null : "bell")} className="relative grid size-10 place-items-center rounded-xl hover:bg-white/[0.05]" aria-label={tr(`الإشعارات: ${attentionCount}`, `Notifications: ${attentionCount}`)}>
              <Bell className="size-5 text-[#4fc3ff]" />
              {attentionCount ? (
                <span className="absolute -top-0.5 -right-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-red-500 px-1 text-[11px] font-bold">{attentionCount}</span>
              ) : null}
            </button>
            {popup === "bell" ? (
              <div className={`${popupPanel} right-0 w-72`}>
                {attention.length ? (
                  attention.map((item) => (
                    <button key={item.section} onClick={() => go(item.section)} className="flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-start text-sm hover:bg-white/[0.05]">
                      <span>{tr(item.ar, item.en)}</span>
                      <span className="grid h-5 min-w-5 shrink-0 place-items-center rounded-full bg-red-500/90 px-1 text-[11px] font-bold">{item.count}</span>
                    </button>
                  ))
                ) : (
                  <p className="px-3 py-2 text-sm text-slate-400">{tr("لا يوجد ما ينتظر تصرفك الآن.", "Nothing is waiting for you right now.")}</p>
                )}
              </div>
            ) : null}
          </div>

          <span dir={dir} className="hidden shrink-0 items-center gap-2 text-sm md:inline-flex">
            <span className={`size-2.5 rounded-full ${online ? "bg-emerald-400" : "bg-red-400"}`} />
            {online ? tr("متصل", "Online") : tr("غير متصل", "Offline")}
          </span>

          <div dir={dir} className="flex shrink-0 items-center gap-3 border-s border-white/10 ps-3">
            <div className="hidden text-end sm:block">
              <div className="max-w-[160px] truncate text-sm font-bold">{displayName}</div>
              <div className="text-[11px] text-slate-400">{tr("مدير النظام", "System admin")}</div>
            </div>
            {profile?.avatar_url ? (
              <img src={profile.avatar_url} alt="" className="size-10 rounded-full border border-[#4fc3ff]/50 object-cover" />
            ) : (
              <div className="grid size-10 place-items-center rounded-full bg-linear-to-br from-[#39d0ff] to-[#6d5cff] text-sm font-bold">{avatarInitial}</div>
            )}
          </div>
        </header>

        <div className="flex-1 p-4 sm:p-5">
          {active !== "overview" ? <h1 className="mx-auto mb-4 max-w-[1500px] text-xl font-bold">{title}</h1> : null}
          {active === "overview" ? <AdminDashboardHome data={dashboard} usage={usage} token={session.access_token} setActive={go} /> : null}
          {active === "requests" ? <AdminRequests {...props} /> : null}
          {active === "projects" ? <AdminProjects {...props} /> : null}
          {active === "messages" ? <AdminMessages {...props} /> : null}
          {active === "support" ? <AdminSupport {...props} /> : null}
          {active === "finance" ? <AdminFinance {...props} /> : null}
          {active === "reviews" ? <AdminReviews {...props} /> : null}
          {active === "clients" ? <AdminClients {...props} /> : null}
          {active === "inbox" ? <AdminInbox {...props} /> : null}
          {active === "content" ? <AdminContent /> : null}
          {active === "points" ? <AdminPoints clients={dashboard.clients} /> : null}
          {active === "creators" ? <AdminCreators clients={dashboard.clients} /> : null}
          {active === "packages" ? <AdminPackages clients={dashboard.clients} /> : null}
          {active === "referrals" ? <AdminReferrals clients={dashboard.clients} /> : null}
          {active === "ai" ? <AdminAi data={dashboard} adminId={session.user.id} token={session.access_token} usage={usage} reloadUsage={reloadUsage} /> : null}
        </div>

        <footer dir="ltr" className="flex flex-wrap items-center justify-between gap-2 border-t border-[#1c2a66]/70 px-5 py-3 text-xs text-slate-400">
          <span>© {new Date().getFullYear()} AT_PLUS_1 — All Rights Reserved.</span>
          <span className="font-bold text-[#39d0ff]">Powered by AT_PLUS_1</span>
          <span dir={dir}>{tr("معًا .. نحو الإبداع الرقمي", "Together, toward digital creativity")}</span>
        </footer>
      </main>
    </div>
  );
}

function AdminSidebar({
  active,
  setActive,
  onSignOut,
  unread,
  repliesToday,
}: {
  active: string;
  setActive: (value: string) => void;
  onSignOut: () => void;
  unread: number;
  repliesToday: number;
}) {
  const { tr } = usePrefs();
  return (
    <>
      <Link to="/" className="grid shrink-0 place-items-center gap-1 px-3 text-center" dir="ltr">
        <LogoMark className="size-14" />
        <div className="mt-1 text-xl font-extrabold tracking-tight">AT_PLUS_1</div>
        <div className="text-[11px] text-slate-300">Manage. Build. Deliver.</div>
      </Link>
      <nav className="mt-5 min-h-0 flex-1 space-y-1 overflow-y-auto overscroll-contain [scrollbar-width:thin]">
        {adminNav.map(([key, ar, en, Icon]) => (
          <button
            key={key}
            onClick={() => setActive(key)}
            aria-current={active === key ? "page" : undefined}
            className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-start text-sm transition ${active === key ? "border border-[#39d0ff]/60 bg-linear-to-l from-[#1f8fff] to-[#0d3fa8] font-bold text-white shadow-[0_0_18px_-4px_rgba(57,208,255,0.8)]" : "text-slate-200 hover:bg-white/[0.05]"}`}
          >
            <Icon className={`size-[18px] shrink-0 ${active === key ? "text-white" : "text-[#4f9dff]"}`} />
            <span className="min-w-0 flex-1 leading-5">{tr(ar, en)}</span>
            {key === "messages" && unread ? (
              <span className="grid h-5 min-w-5 shrink-0 place-items-center rounded-full bg-red-500 px-1 text-[11px] font-bold">{unread}</span>
            ) : null}
          </button>
        ))}
      </nav>
      <button onClick={() => setActive("ai")} className="mt-3 shrink-0 rounded-xl border border-[#3a2f8f]/70 bg-linear-to-b from-[#1a1550] to-[#0e0c2e] p-3 text-center">
        <Bot className="mx-auto size-6 text-amber-300" />
        <div className="mt-1 text-xs text-slate-300">{tr("ردود المساعد الذكي اليوم", "AI assistant replies today")}</div>
        <div className="text-lg font-extrabold">{repliesToday}</div>
      </button>
      <button onClick={onSignOut} className="mt-3 flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl border border-[#5a48d6]/60 bg-linear-to-l from-[#3a2bb0] to-[#22186e] text-sm font-bold hover:brightness-110">
        <LogOut className="size-[17px]" />
        {tr("تسجيل الخروج", "Sign out")}
      </button>
    </>
  );
}
