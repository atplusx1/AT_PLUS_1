import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import {
  Bell,
  Download,
  FileText,
  FolderKanban,
  Home,
  MessageCircle,
  Plus,
  Settings,
  UserRound,
  WalletCards,
  LifeBuoy,
  ReceiptText,
  Star,
  Users,
  LogOut,
  Menu,
} from "lucide-react";
import { Children, useCallback, useEffect, useState, type FormEvent, type ReactNode } from "react";
import { useSession } from "@/lib/auth";
import { usePrefs } from "@/lib/preferences";
import {
  loadClientDashboard,
  subscribeToClientDashboard,
  type ClientDashboardData,
} from "@/lib/portal-data";
import { supabase } from "@/lib/supabase";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/account")({
  head: () => ({ meta: seo("حساب العميل", "إدارة الطلبات والمشروعات والفواتير في AT_PLUS_1.") }),
  component: AccountDashboard,
});

const clientNav = [
  ["overview", "الرئيسية", "Overview", Home],
  ["profile", "الملف الشخصي", "Profile", UserRound],
  ["new-request", "طلب خدمة جديدة", "New request", Plus],
  ["requests", "طلباتي", "My requests", ReceiptText],
  ["projects", "مشروعاتي", "My projects", FolderKanban],
  ["messages", "المحادثات", "Messages", MessageCircle],
  ["notifications", "الإشعارات", "Notifications", Bell],
  ["billing", "الفواتير والمدفوعات", "Billing", WalletCards],
  ["documents", "العقود والمستندات", "Documents", FileText],
  ["files", "ملفاتي وتسليماتي", "Files", Download],
  ["support", "الدعم الفني", "Support", LifeBuoy],
  ["reviews", "التقييمات", "Reviews", Star],
  ["referral", "دعوة صديق", "Referral", Users],
  ["settings", "الإعدادات", "Settings", Settings],
] as const;

function AccountDashboard() {
  const { tr } = usePrefs();
  const { session, loading } = useSession();
  const navigate = useNavigate();
  const [active, setActive] = useState("overview");
  const [mobileOpen, setMobileOpen] = useState(false);
  const [dashboard, setDashboard] = useState<ClientDashboardData | null>(null);
  const [dataError, setDataError] = useState<string | null>(null);
  const [loadingData, setLoadingData] = useState(true);
  const requestIdsKey = dashboard?.requests.map((request) => request.id).join(",") ?? "";
  const projectIdsKey = dashboard?.projects.map((project) => project.id).join(",") ?? "";

  useEffect(() => {
    if (!loading && !session) void navigate({ to: "/login" });
  }, [loading, navigate, session]);

  const refresh = useCallback(async () => {
    if (!session) return;
    try {
      setDashboard(await loadClientDashboard(session.user.id));
      setDataError(null);
    } catch (error) {
      console.error("[client portal] failed to load dashboard", error);
      setDataError(error instanceof Error ? error.message : "تعذّر تحميل بيانات الحساب.");
    } finally {
      setLoadingData(false);
    }
  }, [session]);

  useEffect(() => {
    if (!session) return;
    void refresh();
    try {
      return subscribeToClientDashboard(
        session.user.id,
        requestIdsKey ? requestIdsKey.split(",") : [],
        projectIdsKey ? projectIdsKey.split(",") : [],
        () => void refresh(),
        (status) => {
          if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
            setDataError("تعذّر الاتصال بالتحديثات الفورية. تحقق من تفعيل Supabase Realtime.");
          }
        },
      );
    } catch (error) {
      console.error("[client portal] failed to subscribe to realtime updates", error);
      setDataError(error instanceof Error ? error.message : "تعذّر الاتصال بالتحديثات الفورية.");
      return undefined;
    }
  }, [projectIdsKey, refresh, requestIdsKey, session]);

  const signOut = async () => {
    await supabase?.auth.signOut();
    void navigate({ to: "/" });
  };

  const activeItem = clientNav.find((item) => item[0] === active);
  const title = activeItem ? tr(activeItem[1], activeItem[2]) : tr("الرئيسية", "Overview");
  const displayName =
    typeof session?.user.user_metadata["full_name"] === "string"
      ? session.user.user_metadata["full_name"]
      : (session?.user.email ?? "");
  const avatarInitial = displayName.trim().charAt(0).toUpperCase();

  if (loading || !session) return <PortalLoading />;

  return (
    <div className="min-h-screen bg-[#080b16] text-white" dir="rtl">
      <aside className="fixed inset-y-0 end-0 z-40 hidden w-[260px] border-s border-white/[0.07] bg-[#0d1020]/95 px-4 py-5 backdrop-blur-xl lg:start-0 lg:end-auto lg:flex lg:flex-col">
        <SidebarContent active={active} setActive={setActive} onSignOut={signOut} />
      </aside>

      {mobileOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            className="absolute inset-0 bg-black/65"
            onClick={() => setMobileOpen(false)}
            aria-label="إغلاق القائمة"
          />
          <aside className="absolute inset-y-0 end-0 flex w-[280px] max-w-[86vw] flex-col border-s border-white/10 bg-[#0d1020] px-4 py-5">
            <SidebarContent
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

      <main className="min-h-screen lg:ms-[260px]">
        <header className="sticky top-0 z-30 flex h-[76px] items-center justify-between border-b border-white/[0.07] bg-[#080b16]/85 px-4 backdrop-blur-xl sm:px-7">
          <div className="flex items-center gap-3">
            <button
              className="grid size-10 place-items-center rounded-xl border border-white/10 lg:hidden"
              onClick={() => setMobileOpen(true)}
            >
              <Menu className="size-5" />
            </button>
            <div>
              <p className="text-xs text-slate-400">{tr("بوابة العميل", "Client portal")}</p>
              <h1 className="mt-0.5 text-lg font-bold">{title}</h1>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <div className="hidden text-end sm:block">
              <div className="text-sm font-semibold">{displayName}</div>
              <div className="text-xs text-slate-500">{session.user.email}</div>
            </div>
            <div className="grid size-10 place-items-center rounded-full border-2 border-[#64d9ff]/40 bg-gradient-to-br from-[#7d66ff] to-[#2bb9de] text-sm font-bold">
              {avatarInitial}
            </div>
          </div>
        </header>

        <div className="p-4 sm:p-7">
          <PortalContent
            active={active}
            data={dashboard}
            error={dataError}
            loading={loadingData}
            userId={session.user.id}
            email={session.user.email ?? ""}
            authName={displayName}
            refresh={() => void refresh()}
            setActive={setActive}
          />
        </div>
      </main>
    </div>
  );
}

function PortalLoading() {
  const { tr } = usePrefs();
  return (
    <div
      className="grid min-h-screen place-items-center bg-[#080b16] text-sm text-slate-400"
      dir="rtl"
    >
      {tr("جارٍ التحقق من الحساب...", "Checking your account...")}
    </div>
  );
}

function SidebarContent({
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
      <Link to="/" className="flex shrink-0 items-center gap-3 px-2">
        <div className="grid size-10 place-items-center rounded-xl bg-gradient-to-br from-[#61dafb] to-[#7c5cff] text-sm font-black text-[#090c18] shadow-[0_0_24px_rgba(97,218,251,.18)]">
          AT
        </div>
        <div>
          <div className="text-sm font-extrabold tracking-wide">AT_PLUS_1</div>
          <div className="mt-0.5 text-[10px] text-slate-500">CLIENT PORTAL</div>
        </div>
      </Link>
      <nav className="mt-7 min-h-0 flex-1 space-y-1 overflow-y-auto overscroll-contain pe-1 [scrollbar-width:thin]">
        {clientNav.map(([key, ar, en, Icon]) => (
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
        تسجيل الخروج
      </button>
    </>
  );
}

function PortalContent({
  active,
  data,
  error,
  loading,
  userId,
  email,
  authName,
  refresh,
  setActive,
}: {
  active: string;
  data: ClientDashboardData | null;
  error: string | null;
  loading: boolean;
  userId: string;
  email: string;
  authName: string;
  refresh: () => void;
  setActive: (value: string) => void;
}) {
  const { tr } = usePrefs();

  if (loading && !data)
    return (
      <p className="p-8 text-center text-sm text-slate-400">
        {tr("جارٍ تحميل بيانات Supabase...", "Loading your Supabase data...")}
      </p>
    );
  if (error && !data) {
    return (
      <section className="rounded-2xl border border-red-400/20 bg-red-400/5 p-6 text-sm text-red-200">
        <p>
          {tr(
            "تعذّر تحميل بيانات حسابك من Supabase:",
            "Could not load your account data from Supabase:",
          )}{" "}
          {error}
        </p>
        <button onClick={refresh} className="mt-4 rounded-lg bg-white/10 px-3 py-2">
          {tr("إعادة المحاولة", "Retry")}
        </button>
      </section>
    );
  }
  if (!data) return null;

  const visibleError = [error, ...data.warnings].filter(Boolean).join(" · ");
  const unreadCount = data.notifications.filter(
    (notification) => notification.is_read === false,
  ).length;
  const stats = [
    [tr("الطلبات", "Requests"), data.requests.length, "requests"],
    [tr("المشروعات", "Projects"), data.projects.length, "projects"],
    [tr("المدفوعات", "Payments"), data.payments.length, "billing"],
    [tr("إشعارات غير مقروءة", "Unread notifications"), unreadCount, "notifications"],
  ] as const;

  if (active === "overview") {
    return (
      <div className="mx-auto max-w-[1500px]">
        {visibleError ? (
          <p className="mb-4 rounded-xl border border-amber-300/20 bg-amber-300/5 p-3 text-sm text-amber-200">
            {visibleError}
          </p>
        ) : null}
        <section className="rounded-2xl border border-white/[0.08] bg-gradient-to-l from-[#17112f] via-[#11182a] to-[#0d1b29] p-5 sm:p-7">
          <p className="text-sm text-slate-400">
            {tr("لوحة تحكم AT_PLUS_1", "AT_PLUS_1 dashboard")}
          </p>
          <h2 className="mt-2 text-2xl font-extrabold sm:text-3xl">
            {data.profile?.full_name
              ? `${tr("أهلًا", "Welcome")}, ${data.profile.full_name}`
              : authName
                ? `${tr("أهلًا", "Welcome")}, ${authName}`
                : tr("مرحبًا بك", "Welcome")}
          </h2>
          <p className="mt-2 text-sm text-slate-400">
            {data.profile?.account_status ?? tr("حالة الحساب غير محددة", "Account status not set")}
          </p>
          <button
            onClick={() => setActive("new-request")}
            className="mt-5 inline-flex h-10 items-center gap-2 rounded-xl bg-gradient-to-l from-[#54bfff] to-[#7b61ff] px-4 text-sm font-bold"
          >
            <Plus className="size-4" /> {tr("طلب خدمة جديدة", "New service request")}
          </button>
        </section>
        <div className="mt-5 grid grid-cols-2 gap-3 xl:grid-cols-4">
          {stats.map(([label, count, section]) => (
            <button
              key={section}
              onClick={() => setActive(section)}
              className="rounded-2xl border border-white/[0.07] bg-white/[0.035] p-4 text-start sm:p-5"
            >
              <div className="text-2xl font-extrabold text-[#75daf8]">{count}</div>
              <div className="mt-2 text-sm text-slate-300">{label}</div>
            </button>
          ))}
        </div>
        <div className="mt-5 grid gap-5 xl:grid-cols-2">
          <DataList
            title={tr("أحدث الطلبات", "Recent requests")}
            empty={tr("لا توجد طلبات مرتبطة بحسابك.", "No requests are linked to your account.")}
            onViewAll={() => setActive("requests")}
          >
            {data.requests.slice(0, 5).map((request) => (
              <DataRow
                key={request.id}
                title={request.title}
                detail={`${request.request_number} · ${request.site_type}`}
                status={request.status}
                date={request.created_at}
              />
            ))}
          </DataList>
          <DataList
            title={tr("مشروعاتي", "My projects")}
            empty={tr("لا توجد مشروعات مرتبطة بحسابك.", "No projects are linked to your account.")}
            onViewAll={() => setActive("projects")}
          >
            {data.projects.slice(0, 5).map((project) => (
              <DataRow
                key={project.id}
                title={project.title}
                detail={project.project_number}
                status={project.status}
                date={project.due_date}
                progress={project.progress}
              />
            ))}
          </DataList>
        </div>
      </div>
    );
  }

  if (active === "new-request") {
    return (
      <RequestForm
        userId={userId}
        onCreated={() => {
          void refresh();
          setActive("requests");
        }}
      />
    );
  }
  if (active === "requests") {
    return (
      <DataPage
        title={tr("طلباتي", "My requests")}
        empty={tr("لا توجد طلبات مرتبطة بحسابك.", "No requests are linked to your account.")}
        error={visibleError}
      >
        {data.requests.map((request) => (
          <DataRow
            key={request.id}
            title={request.title}
            detail={`${request.request_number} · ${request.site_type}`}
            status={request.status}
            date={request.created_at}
          />
        ))}
      </DataPage>
    );
  }
  if (active === "projects") {
    return (
      <DataPage
        title={tr("مشروعاتي", "My projects")}
        empty={tr("لا توجد مشروعات مرتبطة بحسابك.", "No projects are linked to your account.")}
        error={visibleError}
      >
        {data.projects.map((project) => (
          <DataRow
            key={project.id}
            title={project.title}
            detail={project.project_number}
            status={project.status}
            date={project.due_date}
            progress={project.progress}
          />
        ))}
      </DataPage>
    );
  }
  if (active === "notifications") {
    return (
      <DataPage
        title={tr("الإشعارات", "Notifications")}
        empty={tr("لا توجد إشعارات.", "No notifications.")}
        error={visibleError}
      >
        {data.notifications.map((notification) => (
          <DataRow
            key={notification.id}
            title={notification.title}
            detail={notification.body ?? ""}
            status={notification.is_read ? tr("مقروء", "Read") : tr("غير مقروء", "Unread")}
            date={notification.created_at}
          />
        ))}
      </DataPage>
    );
  }
  if (active === "billing") {
    return (
      <DataPage
        title={tr("المدفوعات", "Payments")}
        empty={tr("لا توجد مدفوعات مرتبطة بحسابك.", "No payments are linked to your account.")}
        error={visibleError}
      >
        {data.payments.map((payment) => (
          <DataRow
            key={payment.id}
            title={`${payment.amount} ${payment.currency ?? ""}`}
            detail={payment.id}
            status={payment.status ?? ""}
            date={payment.created_at}
          />
        ))}
      </DataPage>
    );
  }
  if (active === "messages") {
    return (
      <DataPage
        title={tr("المحادثات", "Messages")}
        empty={tr(
          "لا توجد رسائل مرتبطة بطلباتك أو مشروعاتك.",
          "No messages are linked to your requests or projects.",
        )}
        error={visibleError}
      >
        {data.messages.map((message) => (
          <DataRow
            key={message.id}
            title={message.body}
            detail={message.project_id ?? message.request_id ?? ""}
            status={message.is_read ? tr("مقروءة", "Read") : tr("غير مقروءة", "Unread")}
            date={message.created_at}
          />
        ))}
      </DataPage>
    );
  }
  if (active === "files" || active === "documents") {
    return (
      <DataPage
        title={
          active === "files"
            ? tr("ملفاتي وتسليماتي", "Files & deliveries")
            : tr("المستندات والتسليمات", "Documents & deliveries")
        }
        empty={tr(
          "لا توجد تسليمات مرتبطة بمشروعاتك.",
          "No deliveries are linked to your projects.",
        )}
        error={visibleError}
      >
        {data.deliveries.map((delivery) => (
          <div key={delivery.id}>
            <DataRow
              title={delivery.version_type}
              detail={delivery.notes ?? delivery.project_id}
              status={
                delivery.client_approved
                  ? tr("تمت الموافقة", "Approved")
                  : tr("بانتظار المراجعة", "Awaiting review")
              }
              date={delivery.created_at}
            />
            {delivery.preview_url ? (
              <a
                href={delivery.preview_url}
                target="_blank"
                rel="noreferrer"
                className="mt-2 inline-block text-xs text-[#75dafa]"
              >
                {tr("فتح رابط التسليم", "Open delivery link")}
              </a>
            ) : null}
          </div>
        ))}
      </DataPage>
    );
  }
  if (active === "reviews") {
    return (
      <DataPage
        title={tr("التقييمات", "Reviews")}
        empty={tr("لا توجد تقييمات مرتبطة بمشروعاتك.", "No reviews are linked to your projects.")}
        error={visibleError}
      >
        {data.reviews.map((review) => (
          <DataRow
            key={review.id}
            title={`${review.rating} / 5`}
            detail={review.comment ?? review.project_id}
            status={
              review.is_approved ? tr("معتمد", "Approved") : tr("قيد المراجعة", "Under review")
            }
            date={review.created_at}
          />
        ))}
      </DataPage>
    );
  }
  if (active === "profile") {
    return (
      <DataPage
        title={tr("الملف الشخصي", "Profile")}
        empty={tr("لا يوجد ملف شخصي مرتبط بهذا الحساب.", "No profile is linked to this account.")}
        error={visibleError}
      >
        <DataRow
          title={data.profile?.full_name ?? authName}
          detail={[data.profile?.phone, email].filter(Boolean).join(" · ")}
          status={data.profile?.account_status ?? ""}
          date={data.profile?.created_at ?? null}
        />
      </DataPage>
    );
  }

  function RequestForm({ userId, onCreated }: { userId: string; onCreated: () => void }) {
    const { tr } = usePrefs();
    const [title, setTitle] = useState("");
    const [siteType, setSiteType] = useState("website");
    const [description, setDescription] = useState("");
    const [budgetMin, setBudgetMin] = useState("");
    const [budgetMax, setBudgetMax] = useState("");
    const [error, setError] = useState<string | null>(null);
    const [submitted, setSubmitted] = useState(false);
    const [saving, setSaving] = useState(false);

    const submit = async (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      setError(null);
      setSubmitted(false);
      const min = budgetMin ? Number(budgetMin) : null;
      const max = budgetMax ? Number(budgetMax) : null;
      if (!userId || !supabase) {
        setError(
          tr(
            "تعذّر التحقق من الحساب أو الاتصال بقاعدة البيانات.",
            "Could not verify the account or connect to the database.",
          ),
        );
        return;
      }
      if (min !== null && (!Number.isFinite(min) || min < 0)) {
        setError(tr("أدخل حدًا أدنى صحيحًا للميزانية.", "Enter a valid minimum budget."));
        return;
      }
      if (max !== null && (!Number.isFinite(max) || max < 0 || (min !== null && max < min))) {
        setError(
          tr(
            "أدخل حدًا أعلى صحيحًا لا يقل عن الحد الأدنى.",
            "Enter a valid maximum budget greater than or equal to the minimum.",
          ),
        );
        return;
      }
      setSaving(true);
      const { error: insertError } = await supabase.from("requests").insert({
        client_id: userId,
        request_number: `REQ-${crypto.randomUUID().replaceAll("-", "").slice(0, 12).toUpperCase()}`,
        title: title.trim(),
        site_type: siteType,
        description: description.trim() || null,
        budget_min: min,
        budget_max: max,
        status: "new",
      });
      setSaving(false);
      if (insertError) {
        console.error("[client portal] failed to create service request", insertError);
        setError(insertError.message);
        return;
      }
      setSubmitted(true);
      onCreated();
    };

    return (
      <section className="mx-auto max-w-3xl rounded-2xl border border-white/[0.07] bg-white/[0.025] p-5 sm:p-7">
        <h2 className="text-xl font-bold">{tr("طلب خدمة جديدة", "New service request")}</h2>
        <p className="mt-2 text-sm text-slate-400">
          {tr(
            "سيُحفظ الطلب مباشرة في حسابك على Supabase.",
            "Your request will be saved directly to your Supabase account.",
          )}
        </p>
        <form onSubmit={(event) => void submit(event)} className="mt-6 grid gap-4">
          <label className="grid gap-2 text-sm">
            {tr("اسم المشروع", "Project name")}
            <input
              required
              maxLength={150}
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              className="h-11 rounded-xl border border-white/10 bg-[#0d1120] px-3 outline-none focus:border-[#64d9ff]/50"
            />
          </label>
          <label className="grid gap-2 text-sm">
            {tr("نوع الخدمة", "Service type")}
            <select
              value={siteType}
              onChange={(event) => setSiteType(event.target.value)}
              className="h-11 rounded-xl border border-white/10 bg-[#0d1120] px-3 outline-none focus:border-[#64d9ff]/50"
            >
              <option value="website">{tr("موقع إلكتروني", "Website")}</option>
              <option value="ecommerce">{tr("متجر إلكتروني", "E-commerce")}</option>
              <option value="landing_page">{tr("صفحة هبوط", "Landing page")}</option>
              <option value="ui_ux">{tr("تصميم واجهات", "UI/UX design")}</option>
              <option value="web_app">{tr("تطبيق ويب أو نظام", "Web app or system")}</option>
              <option value="maintenance">
                {tr("صيانة وتطوير", "Maintenance and improvements")}
              </option>
              <option value="other">{tr("أخرى", "Other")}</option>
            </select>
          </label>
          <label className="grid gap-2 text-sm">
            {tr("وصف المشروع", "Project description")}
            <textarea
              maxLength={5000}
              rows={5}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              className="rounded-xl border border-white/10 bg-[#0d1120] p-3 outline-none focus:border-[#64d9ff]/50"
            />
          </label>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="grid gap-2 text-sm">
              {tr("الميزانية من (اختياري)", "Budget from (optional)")}
              <input
                type="number"
                min="0"
                step="0.01"
                value={budgetMin}
                onChange={(event) => setBudgetMin(event.target.value)}
                className="h-11 rounded-xl border border-white/10 bg-[#0d1120] px-3 outline-none focus:border-[#64d9ff]/50"
              />
            </label>
            <label className="grid gap-2 text-sm">
              {tr("إلى (اختياري)", "To (optional)")}
              <input
                type="number"
                min="0"
                step="0.01"
                value={budgetMax}
                onChange={(event) => setBudgetMax(event.target.value)}
                className="h-11 rounded-xl border border-white/10 bg-[#0d1120] px-3 outline-none focus:border-[#64d9ff]/50"
              />
            </label>
          </div>
          {error ? (
            <p
              role="alert"
              className="rounded-xl border border-red-400/20 bg-red-400/5 p-3 text-sm text-red-200"
            >
              {error}
            </p>
          ) : null}
          {submitted ? (
            <p
              role="status"
              className="rounded-xl border border-emerald-400/20 bg-emerald-400/5 p-3 text-sm text-emerald-200"
            >
              {tr("تم إرسال طلبك بنجاح.", "Your request was submitted successfully.")}
            </p>
          ) : null}
          <button
            type="submit"
            disabled={saving}
            className="h-11 rounded-xl bg-gradient-to-l from-[#54bfff] to-[#7b61ff] px-4 text-sm font-bold disabled:opacity-60"
          >
            {saving ? tr("جارٍ الإرسال...", "Submitting...") : tr("إرسال الطلب", "Submit request")}
          </button>
        </form>
      </section>
    );
  }

  const item = clientNav.find((entry) => entry[0] === active);
  return (
    <section className="mx-auto max-w-[1500px] rounded-2xl border border-dashed border-white/[0.10] bg-white/[0.015] p-8 text-center">
      <h2 className="text-lg font-bold">{item ? tr(item[1], item[2]) : active}</h2>
      <p className="mt-2 text-sm text-slate-400">
        {tr(
          "هذه الوحدة غير مرتبطة بجدول Supabase حاليًا، لذلك لا نعرض محتوى تجريبيًا.",
          "This area is not connected to a Supabase table yet, so no sample content is shown.",
        )}
      </p>
    </section>
  );
}

function DataPage({
  title,
  empty,
  error,
  children,
}: {
  title: string;
  empty: string;
  error: string | null;
  children: ReactNode;
}) {
  const { tr } = usePrefs();
  return (
    <section className="mx-auto max-w-[1500px] rounded-2xl border border-white/[0.07] bg-white/[0.025] p-4 sm:p-6">
      <h2 className="text-xl font-bold">{title}</h2>
      {error ? (
        <p className="mt-4 rounded-xl border border-amber-300/20 bg-amber-300/5 p-3 text-sm text-amber-200">
          {error}
        </p>
      ) : null}
      <div className="mt-4 space-y-3">
        {Children.count(children) ? (
          children
        ) : (
          <p className="rounded-xl bg-white/[0.03] p-5 text-sm text-slate-400">
            {empty || tr("لا توجد بيانات.", "No data.")}
          </p>
        )}
      </div>
    </section>
  );
}

function DataList({
  title,
  empty,
  onViewAll,
  children,
}: {
  title: string;
  empty: string;
  onViewAll: () => void;
  children: ReactNode;
}) {
  const { tr } = usePrefs();
  return (
    <section className="rounded-2xl border border-white/[0.07] bg-white/[0.025] p-4 sm:p-5">
      <div className="flex items-center justify-between gap-3">
        <h3 className="font-bold">{title}</h3>
        <button onClick={onViewAll} className="text-xs text-[#75dafa]">
          {tr("عرض الكل", "View all")}
        </button>
      </div>
      <div className="mt-4 space-y-3">
        {Children.count(children) ? (
          children
        ) : (
          <p className="rounded-xl bg-white/[0.03] p-4 text-sm text-slate-400">{empty}</p>
        )}
      </div>
    </section>
  );
}

function DataRow({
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
        <div className="min-w-0">
          <h3 className="truncate text-sm font-bold">{title}</h3>
          <p className="mt-1 break-all text-xs text-slate-500">{detail}</p>
        </div>
        <span className="rounded-full bg-[#7863ff]/10 px-2.5 py-1 text-xs text-[#c2baff]">
          {status || "—"}
        </span>
      </div>
      <div className="mt-3 flex items-center justify-between text-xs text-slate-500">
        <time>{date ? new Date(date).toLocaleDateString() : "—"}</time>
        {progress !== undefined && progress !== null ? <span>{progress}%</span> : null}
      </div>
      {progress !== undefined && progress !== null ? (
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/[0.07]">
          <div
            className="h-full rounded-full bg-gradient-to-l from-[#62d6f4] to-[#7b67ff]"
            style={{ width: `${Math.min(100, Math.max(0, progress))}%` }}
          />
        </div>
      ) : null}
    </div>
  );
}
