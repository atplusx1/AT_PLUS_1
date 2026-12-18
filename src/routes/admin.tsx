import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import {
  CircleDollarSign,
  ClipboardList,
  FolderKanban,
  Inbox,
  LayoutDashboard,
  LifeBuoy,
  LogOut,
  Menu,
  MessageCircle,
  Package,
  ShieldCheck,
  Star,
  Users,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { AdminContent } from "@/components/admin-content";
import {
  AdminClients,
  AdminFinance,
  AdminInbox,
  AdminMessages,
  AdminOverview,
  AdminProjects,
  AdminRequests,
  AdminReviews,
  AdminSupport,
} from "@/components/admin-sections";
import { isAdminAccount, loadAdminData, subscribeToAdminData, type AdminData } from "@/lib/admin-data";
import { useSession } from "@/lib/auth";
import { usePrefs } from "@/lib/preferences";
import { seo } from "@/lib/seo";
import { supabase } from "@/lib/supabase";

export const Route = createFileRoute("/admin")({
  head: () => ({ meta: seo("لوحة الإدارة", "مركز إدارة AT_PLUS_1 للعملاء والمشروعات والطلبات.") }),
  component: AdminDashboard,
});

const adminNav = [
  ["overview", "الرئيسية", "Overview", LayoutDashboard],
  ["requests", "الطلبات", "Requests", ClipboardList],
  ["projects", "المشروعات", "Projects", FolderKanban],
  ["messages", "المحادثات", "Messages", MessageCircle],
  ["support", "طلبات التعديل", "Change requests", LifeBuoy],
  ["finance", "المدفوعات", "Payments", CircleDollarSign],
  ["reviews", "التقييمات", "Reviews", Star],
  ["clients", "العملاء", "Clients", Users],
  ["inbox", "رسائل التواصل", "Contact messages", Inbox],
  ["content", "محتوى الموقع", "Site content", Package],
] as const;

function AdminDashboard() {
  const navigate = useNavigate();
  const { tr } = usePrefs();
  const { session, loading } = useSession();
  const [active, setActive] = useState("overview");
  const [mobileOpen, setMobileOpen] = useState(false);
  // null while checking; the database, not this page, decides who is an admin.
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);
  const [dashboard, setDashboard] = useState<AdminData | null>(null);
  const [dataError, setDataError] = useState(false);
  const userId = session?.user.id;
  const activeItem = adminNav.find((item) => item[0] === active);
  const title = activeItem ? tr(activeItem[1], activeItem[2]) : "";
  const displayName =
    typeof session?.user.user_metadata["full_name"] === "string"
      ? session.user.user_metadata["full_name"]
      : (session?.user.email ?? "");
  const avatarInitial = displayName.trim().charAt(0).toUpperCase();

  useEffect(() => {
    if (!loading && !session) void navigate({ to: "/login" });
  }, [loading, navigate, session]);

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
    try {
      return subscribeToAdminData(() => void refresh());
    } catch (error) {
      console.error("[admin portal] failed to subscribe to live updates", error);
      return undefined;
    }
  }, [isAdmin, refresh]);

  const signOut = async () => {
    await supabase?.auth.signOut();
    void navigate({ to: "/" });
  };

  const screen = "grid min-h-screen place-items-center bg-[#070914] px-5 text-center";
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

  return (
    <div className="min-h-screen bg-[#070914] text-white">
      <aside className="fixed inset-y-0 end-0 z-40 hidden w-[255px] border-s border-white/[0.07] bg-[#0a0d19]/95 px-3 py-5 backdrop-blur-xl lg:start-0 lg:end-auto lg:flex lg:flex-col">
        <AdminSidebar active={active} setActive={setActive} onSignOut={signOut} />
      </aside>
      {mobileOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            className="absolute inset-0 bg-black/65"
            onClick={() => setMobileOpen(false)}
            aria-label={tr("إغلاق القائمة", "Close menu")}
          />
          <aside className="absolute inset-y-0 end-0 flex w-[280px] max-w-[86vw] flex-col border-s border-white/10 bg-[#0a0d19] px-3 py-5">
            <AdminSidebar
              active={active}
              setActive={(value) => {
                setActive(value);
                setMobileOpen(false);
              }}
              onSignOut={signOut}
            />
          </aside>
        </div>
      ) : null}

      <main className="min-h-screen lg:ms-[255px]">
        <header className="sticky top-0 z-30 flex h-[76px] items-center justify-between border-b border-white/[0.07] bg-[#070914]/88 px-4 backdrop-blur-xl sm:px-7">
          <div className="flex items-center gap-3">
            <button
              className="grid size-10 place-items-center rounded-xl border border-white/10 lg:hidden"
              onClick={() => setMobileOpen(true)}
              aria-label={tr("فتح القائمة", "Open menu")}
            >
              <Menu className="size-5" />
            </button>
            <div>
              <p className="text-xs text-slate-500">AT_PLUS_1 ADMIN</p>
              <h1 className="mt-0.5 text-lg font-bold">{title}</h1>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-2 rounded-xl border border-white/[0.08] bg-white/[0.04] p-1.5 ps-3">
              <div className="hidden text-start sm:block">
                <div className="text-xs font-bold">{displayName}</div>
                <div className="text-[9px] text-slate-500">{tr("مدير", "Admin")}</div>
              </div>
              <div className="grid size-8 place-items-center rounded-lg bg-gradient-to-br from-[#63daf8] to-[#7462ff] text-xs font-bold">
                {avatarInitial}
              </div>
            </div>
          </div>
        </header>
        <div className="p-4 sm:p-7">
          {active === "overview" ? <AdminOverview {...props} setActive={setActive} /> : null}
          {active === "requests" ? <AdminRequests {...props} /> : null}
          {active === "projects" ? <AdminProjects {...props} /> : null}
          {active === "messages" ? <AdminMessages {...props} /> : null}
          {active === "support" ? <AdminSupport {...props} /> : null}
          {active === "finance" ? <AdminFinance {...props} /> : null}
          {active === "reviews" ? <AdminReviews {...props} /> : null}
          {active === "clients" ? <AdminClients {...props} /> : null}
          {active === "inbox" ? <AdminInbox {...props} /> : null}
          {active === "content" ? <AdminContent /> : null}
        </div>
      </main>
    </div>
  );
}

function AdminSidebar({
  active,
  setActive,
  onSignOut,
}: {
  active: string;
  setActive: (value: string) => void;
  onSignOut: () => void;
}) {
  const { tr } = usePrefs();
  return (
    <>
      <Link to="/" className="flex shrink-0 items-center gap-3 px-3">
        <div className="grid size-10 place-items-center rounded-xl bg-gradient-to-br from-[#61dafb] to-[#7c5cff] text-sm font-black text-[#090c18]">
          AT
        </div>
        <div>
          <div className="text-sm font-extrabold">AT_PLUS_1</div>
          <div className="mt-0.5 text-[9px] font-bold tracking-[.18em] text-[#74d7f5]">
            CONTROL CENTER
          </div>
        </div>
      </Link>
      <nav className="mt-6 min-h-0 flex-1 space-y-1 overflow-y-auto overscroll-contain pe-1 [scrollbar-width:thin]">
        {adminNav.map(([key, ar, en, Icon]) => (
          <button
            key={key}
            onClick={() => setActive(key)}
            className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition ${active === key ? "border border-[#64d9ff]/15 bg-[#64d9ff]/10 text-[#86e2ff]" : "text-slate-400 hover:bg-white/[0.04] hover:text-white"}`}
          >
            <Icon className="size-[17px]" />
            <span>{tr(ar, en)}</span>
          </button>
        ))}
      </nav>
      <button
        onClick={onSignOut}
        className="mt-3 flex shrink-0 items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-slate-400 hover:bg-red-400/10 hover:text-red-300"
      >
        <LogOut className="size-[17px]" />
        {tr("تسجيل الخروج", "Sign out")}
      </button>
    </>
  );
}
