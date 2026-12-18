import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import {
  BarChart3,
  Bell,
  CircleDollarSign,
  ClipboardList,
  FileText,
  FolderKanban,
  LayoutDashboard,
  Menu,
  MessageCircle,
  Package,
  Settings,
  ShieldCheck,
  UserCog,
  Users,
  LifeBuoy,
  LogOut,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { useSession } from "@/lib/auth";
import { supabase } from "@/lib/supabase";
import { seo } from "@/lib/seo";
import {
  loadAdminDashboard,
  subscribeToAdminDashboard,
  type AdminDashboardData,
} from "@/lib/portal-data";

export const Route = createFileRoute("/admin")({
  head: () => ({ meta: seo("لوحة الإدارة", "مركز إدارة AT_PLUS_1 للعملاء والمشروعات والطلبات.") }),
  component: AdminDashboard,
});

const ADMIN_EMAIL = "atplusx1@gmail.com";

const adminNav = [
  ["overview", "الرئيسية", LayoutDashboard],
  ["clients", "إدارة العملاء", Users],
  ["staff", "الموظفون والصلاحيات", UserCog],
  ["requests", "إدارة الطلبات", ClipboardList],
  ["projects", "إدارة المشروعات", FolderKanban],
  ["services", "الخدمات والباقات", Package],
  ["messages", "المحادثات", MessageCircle],
  ["support", "الدعم الفني", LifeBuoy],
  ["finance", "المدفوعات والفواتير", CircleDollarSign],
  ["documents", "العقود والمستندات", FileText],
  ["notifications", "الإشعارات", Bell],
  ["analytics", "التقارير والتحليلات", BarChart3],
  ["security", "الأمان وسجل النشاط", ShieldCheck],
  ["settings", "إعدادات النظام", Settings],
] as const;

function AdminDashboard() {
  const navigate = useNavigate();
  const { session, loading } = useSession();
  const [active, setActive] = useState("overview");
  const [mobileOpen, setMobileOpen] = useState(false);
  const [dashboard, setDashboard] = useState<AdminDashboardData | null>(null);
  const [dataError, setDataError] = useState<string | null>(null);
  const [loadingData, setLoadingData] = useState(true);
  const allowedEmail = session?.user.email?.trim().toLowerCase() === ADMIN_EMAIL;
  const title = adminNav.find((item) => item[0] === active)?.[1] ?? "الرئيسية";
  const displayName =
    typeof session?.user.user_metadata["full_name"] === "string"
      ? session.user.user_metadata["full_name"]
      : (session?.user.email ?? "");
  const avatarInitial = displayName.trim().charAt(0).toUpperCase();

  useEffect(() => {
    if (!loading && !session) void navigate({ to: "/login" });
  }, [loading, navigate, session]);

  const refresh = useCallback(async () => {
    if (!session || !allowedEmail) return null;
    try {
      const next = await loadAdminDashboard(session.user.id);
      setDashboard(next);
      setDataError(null);
      return next;
    } catch (error) {
      console.error("[admin portal] failed to load dashboard", error);
      setDataError(error instanceof Error ? error.message : "تعذّر تحميل بيانات الإدارة.");
      return null;
    } finally {
      setLoadingData(false);
    }
  }, [allowedEmail, session]);

  useEffect(() => {
    if (!session) return;
    let cancelled = false;
    let unsubscribe: (() => void) | undefined;
    void refresh()
      .then((next) => {
        if (!cancelled && next) {
          unsubscribe = subscribeToAdminDashboard(
            () => void refresh(),
            (status) => {
              if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
                setDataError("تعذّر الاتصال بالتحديثات الفورية. تحقق من تفعيل Supabase Realtime.");
              }
            },
          );
        }
      })
      .catch((error: unknown) => {
        console.error("[admin portal] failed to subscribe to realtime updates", error);
        setDataError(error instanceof Error ? error.message : "تعذّر الاتصال بالتحديثات الفورية.");
      });
    return () => {
      cancelled = true;
      unsubscribe?.();
    };
  }, [refresh, session]);

  const signOut = async () => {
    await supabase?.auth.signOut();
    void navigate({ to: "/" });
  };

  if (loading || !session) {
    return (
      <div
        className="grid min-h-screen place-items-center bg-[#070914] text-sm text-slate-400"
        dir="rtl"
      >
        جارٍ التحقق من الحساب...
      </div>
    );
  }
  if (!allowedEmail) {
    return (
      <div
        className="grid min-h-screen place-items-center bg-[#070914] px-5 text-center text-white"
        dir="rtl"
      >
        <div>
          <ShieldCheck className="mx-auto size-10 text-[#75daf8]" />
          <h1 className="mt-4 text-xl font-bold">هذا الحساب غير مصرح له بدخول لوحة الإدارة</h1>
          <p className="mt-2 text-sm text-slate-400">
            سجّل الدخول بالبريد المخصص للإدارة، ويجب أن يكون له دور admin أو super_admin في Supabase.
          </p>
          <Link to="/login" className="mt-5 inline-flex rounded-xl bg-white/10 px-4 py-2 text-sm">
            تسجيل الدخول
          </Link>
        </div>
      </div>
    );
  }
  if (loadingData) {
    return (
      <div
        className="grid min-h-screen place-items-center bg-[#070914] text-sm text-slate-400"
        dir="rtl"
      >
        جارٍ تحميل صلاحيات الإدارة...
      </div>
    );
  }
  if (dataError && !dashboard) {
    return (
      <div
        className="grid min-h-screen place-items-center bg-[#070914] px-5 text-center text-red-200"
        dir="rtl"
      >
        <div>
          <p>تعذّر قراءة صلاحيات أو بيانات الإدارة من Supabase: {dataError}</p>
          <button onClick={() => void refresh()} className="mt-4 rounded-lg bg-white/10 px-3 py-2">
            إعادة المحاولة
          </button>
        </div>
      </div>
    );
  }
  if (!dashboard) {
    return (
      <div
        className="grid min-h-screen place-items-center bg-[#070914] px-5 text-center text-white"
        dir="rtl"
      >
        <div>
          <ShieldCheck className="mx-auto size-10 text-[#75daf8]" />
          <h1 className="mt-4 text-xl font-bold">ليس لديك صلاحية دخول لوحة الإدارة</h1>
          <p className="mt-2 text-sm text-slate-400">
            لا يوجد دور إداري مرتبط بحسابك في user_roles.
          </p>
          <Link to="/account" className="mt-5 inline-flex rounded-xl bg-white/10 px-4 py-2 text-sm">
            العودة إلى حسابي
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#070914] text-white" dir="rtl">
      <aside className="fixed inset-y-0 end-0 z-40 hidden w-[255px] border-s border-white/[0.07] bg-[#0a0d19]/95 px-3 py-5 backdrop-blur-xl lg:start-0 lg:end-auto lg:flex lg:flex-col">
        <AdminSidebar active={active} setActive={setActive} onSignOut={signOut} />
      </aside>
      {mobileOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            className="absolute inset-0 bg-black/65"
            onClick={() => setMobileOpen(false)}
            aria-label="إغلاق القائمة"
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
                <div className="text-[9px] text-slate-500">{dashboard.role}</div>
              </div>
              <div className="grid size-8 place-items-center rounded-lg bg-gradient-to-br from-[#63daf8] to-[#7462ff] text-xs font-bold">
                {avatarInitial}
              </div>
            </div>
          </div>
        </header>
        <div className="p-4 sm:p-7">
          {dataError ? (
            <p className="mb-4 rounded-xl border border-amber-300/20 bg-amber-300/5 p-3 text-sm text-amber-200">
              {dataError}
            </p>
          ) : null}
          <AdminContent active={active} data={dashboard} />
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
        {adminNav.map(([key, label, Icon]) => (
          <button
            key={key}
            onClick={() => setActive(key)}
            className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition ${active === key ? "border border-[#64d9ff]/15 bg-[#64d9ff]/10 text-[#86e2ff]" : "text-slate-400 hover:bg-white/[0.04] hover:text-white"}`}
          >
            <Icon className="size-[17px]" />
            <span>{label}</span>
          </button>
        ))}
      </nav>
      <button
        onClick={onSignOut}
        className="mt-3 flex shrink-0 items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-slate-400 hover:bg-red-400/10 hover:text-red-300"
      >
        <LogOut className="size-[17px]" />
        تسجيل الخروج
      </button>
    </>
  );
}

function AdminContent({ active, data }: { active: string; data: AdminDashboardData }) {
  const { counts } = data;
  const lists = {
    clients: data.clients.map((client) => ({
      id: client.id,
      title: client.full_name,
      detail: client.phone ?? "",
      status: client.account_status ?? "",
      date: client.created_at,
    })),
    requests: data.requests.map((request) => ({
      id: request.id,
      title: request.title,
      detail: `${request.request_number} · ${request.site_type}`,
      status: request.status,
      date: request.created_at,
    })),
    projects: data.projects.map((project) => ({
      id: project.id,
      title: project.title,
      detail: project.project_number,
      status: project.status,
      date: project.due_date,
      progress: project.progress,
    })),
    finance: data.payments.map((payment) => ({
      id: payment.id,
      title: `${payment.amount} ${payment.currency ?? ""}`,
      detail: payment.id,
      status: payment.status ?? "",
      date: payment.created_at,
    })),
  } as const;

  if (active !== "overview") {
    const list =
      active === "clients"
        ? lists.clients
        : active === "requests"
          ? lists.requests
          : active === "projects"
            ? lists.projects
            : active === "finance"
              ? lists.finance
              : null;
    const item = adminNav.find((entry) => entry[0] === active);
    if (!list) {
      return (
        <section className="mx-auto max-w-[1500px] rounded-2xl border border-dashed border-white/[0.10] bg-white/[0.015] p-8 text-center">
          <h2 className="text-lg font-bold">{item?.[1]}</h2>
          <p className="mt-2 text-sm text-slate-400">
            لا يوجد جدول Supabase موصول بهذه الوحدة بعد؛ لا نعرض محتوى تجريبيًا.
          </p>
        </section>
      );
    }
    return (
      <section className="mx-auto max-w-[1500px] rounded-2xl border border-white/[0.07] bg-white/[0.025] p-4 sm:p-6">
        <h2 className="text-xl font-bold">{item?.[1]}</h2>
        {list.length ? (
          <div className="mt-4 space-y-3">
            {list.map((row) => (
              <AdminRow
                key={row.id}
                title={row.title}
                detail={row.detail}
                status={row.status}
                date={row.date}
                {...("progress" in row && typeof row.progress === "number"
                  ? { progress: row.progress }
                  : {})}
              />
            ))}
          </div>
        ) : (
          <p className="mt-4 rounded-xl bg-white/[0.03] p-5 text-sm text-slate-400">
            لا توجد سجلات.
          </p>
        )}
      </section>
    );
  }

  const stats = [
    ["ملفات العملاء", counts.clients, "clients", Users],
    ["الطلبات", counts.requests, "requests", ClipboardList],
    ["المشروعات", counts.projects, "projects", FolderKanban],
    ["المدفوعات", counts.payments, "finance", CircleDollarSign],
  ] as const;
  return (
    <div className="mx-auto max-w-[1500px]">
      <section className="rounded-2xl border border-white/[0.08] bg-white/[0.025] p-5 sm:p-7">
        <h2 className="text-xl font-bold">لوحة الإدارة</h2>
        <p className="mt-2 text-sm text-slate-400">إحصائيات من قاعدة بيانات Supabase.</p>
      </section>
      <div className="mt-5 grid grid-cols-2 gap-3 xl:grid-cols-4">
        {stats.map(([label, count, section, Icon]) => (
          <div
            key={section}
            className="rounded-2xl border border-white/[0.07] bg-white/[0.035] p-4 text-start sm:p-5"
          >
            <Icon className="size-5 text-[#75daf8]" />
            <div className="mt-3 text-2xl font-extrabold">{count}</div>
            <div className="mt-1 text-sm text-slate-400">{label}</div>
          </div>
        ))}
      </div>
      <div className="mt-5 grid gap-5 xl:grid-cols-2">
        <AdminList title="أحدث الطلبات" empty="لا توجد طلبات." rows={lists.requests.slice(0, 5)} />
        <AdminList
          title="أحدث المشروعات"
          empty="لا توجد مشروعات."
          rows={lists.projects.slice(0, 5)}
        />
      </div>
    </div>
  );
}

function AdminList({
  title,
  empty,
  rows,
}: {
  title: string;
  empty: string;
  rows: readonly {
    id: string;
    title: string;
    detail: string;
    status: string;
    date: string | null;
    progress?: number | null;
  }[];
}) {
  return (
    <section className="rounded-2xl border border-white/[0.07] bg-white/[0.025] p-4 sm:p-5">
      <h3 className="font-bold">{title}</h3>
      <div className="mt-4 space-y-3">
        {rows.length ? (
          rows.map((row) => <AdminRow key={row.id} {...row} />)
        ) : (
          <p className="text-sm text-slate-400">{empty}</p>
        )}
      </div>
    </section>
  );
}

function AdminRow({
  title,
  detail,
  status,
  date,
  progress,
}: {
  title: string;
  detail: string;
  status: string;
  date: string | null;
  progress?: number | null;
}) {
  return (
    <div className="rounded-xl border border-white/[0.06] bg-[#0d1120] p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h4 className="text-sm font-bold">{title}</h4>
          <p className="mt-1 text-xs text-slate-500">{detail}</p>
        </div>
        <span className="rounded-full bg-[#7863ff]/10 px-2.5 py-1 text-xs text-[#c2baff]">
          {status || "—"}
        </span>
      </div>
      <div className="mt-3 flex justify-between text-xs text-slate-500">
        <time>{date ? new Date(date).toLocaleDateString() : "—"}</time>
        {progress !== undefined && progress !== null ? <span>{progress}%</span> : null}
      </div>
    </div>
  );
}
