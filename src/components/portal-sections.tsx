import { Check, Copy, KeyRound, Languages, Mail, MessageCircle, Moon, Search, Send, Star, Sun } from "lucide-react";
import { Children, useMemo, useState, type FormEvent, type ReactNode } from "react";
import { AdminBadge, ChatBubble, ChatComposer, ChatScroll } from "@/components/chat";
import { LogoMark } from "@/components/logo";
import { BRAND, CONTACT_EMAIL } from "@/lib/config";
import {
  approveClientDelivery,
  buildClientThreads,
  clientNumber,
  messageRole,
  PROFILE_EXTRA_FIELDS,
  type ClientProfileExtras,
  type ProfileExtraField,
  markNotificationsRead,
  createClientReview,
  createClientRevision,
  reviewableProjects,
  sendClientMessage,
  updateClientProfile,
  type ClientDashboardData,
} from "@/lib/portal-data";
import { usePrefs } from "@/lib/preferences";
import { statusLabel } from "@/lib/status";
import { supabase } from "@/lib/supabase";
import { PasswordInput } from "./ui-kit";

export const card = "mx-auto max-w-[1500px] rounded-2xl border border-white/[0.07] bg-white/[0.025] p-4 sm:p-6";
export const input =
  "h-11 w-full rounded-xl border border-white/10 bg-[#0d1120] px-3 text-sm outline-hidden focus:border-[#64d9ff]/50";
export const area =
  "w-full rounded-xl border border-white/10 bg-[#0d1120] p-3 text-sm outline-hidden focus:border-[#64d9ff]/50";
export const primary =
  "inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-gradient-to-l from-[#54bfff] to-[#7b61ff] px-5 text-sm font-bold disabled:opacity-60";

export const outline =
  "inline-flex h-11 items-center gap-2 rounded-xl border border-white/10 px-4 text-sm hover:bg-white/[0.04]";

export function FormStatus({ error, done }: { error: string | null; done: string | null }) {
  if (error)
    return (
      <p role="alert" className="rounded-xl border border-red-400/20 bg-red-400/5 p-3 text-sm text-red-200">
        {error}
      </p>
    );
  if (done)
    return (
      <p role="status" className="rounded-xl border border-emerald-400/20 bg-emerald-400/5 p-3 text-sm text-emerald-200">
        {done}
      </p>
    );
  return null;
}

/** Runs one save, tracking the busy, error and success states a form shows. */
export function useSave(onChanged: () => void) {
  const { tr } = usePrefs();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const run = async (work: () => Promise<void>, success: string) => {
    setSaving(true);
    setError(null);
    setDone(null);
    try {
      await work();
      setDone(success);
      onChanged();
      return true;
    } catch (cause) {
      console.error("[client portal] save failed", cause);
      setError(tr("تعذّر الحفظ. حاول مرة أخرى.", "Could not save. Please try again."));
      return false;
    } finally {
      setSaving(false);
    }
  };
  return { saving, error, done, run };
}

export function DataPage({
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
        <p className="mt-4 rounded-xl border border-white/10 bg-white/[0.04] p-3 text-sm text-slate-300">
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

export function DataRow({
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
  const { pick } = usePrefs();
  return (
    <div className="rounded-xl border border-white/[0.06] bg-[#0d1120] p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="truncate text-sm font-bold">{title}</h3>
          <p className="mt-1 break-all text-xs text-slate-500">{detail}</p>
        </div>
        <span className="rounded-full bg-[#7863ff]/10 px-2.5 py-1 text-xs text-[#c2baff]">
          {pick(statusLabel(status)) || "—"}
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

type SectionProps = {
  data: ClientDashboardData;
  userId: string;
  error: string;
  onChanged: () => void;
};

function StatusPill({ value }: { value: string | null | undefined }) {
  const { pick } = usePrefs();
  return (
    <span className="shrink-0 rounded-full bg-[#7863ff]/10 px-2.5 py-1 text-xs text-[#c2baff]">
      {pick(statusLabel(value)) || "—"}
    </span>
  );
}

const day = (value: string | null | undefined) => (value ? new Date(value).toLocaleDateString() : "—");

export function ProfileSection({
  data,
  userId,
  email,
  authName,
  onChanged,
  setActive,
}: Omit<SectionProps, "error"> & { email: string; authName: string; setActive: (value: string) => void }) {
  const { tr } = usePrefs();
  const [name, setName] = useState(data.profile?.full_name ?? authName);
  const [phone, setPhone] = useState(data.profile?.phone ?? "");
  const [extras, setExtras] = useState<Record<ProfileExtraField, string>>(() => {
    const start = {} as Record<ProfileExtraField, string>;
    for (const field of PROFILE_EXTRA_FIELDS) start[field] = data.profileExtras?.[field] ?? "";
    return start;
  });
  const save = useSave(onChanged);
  const hasExtras = data.profileExtras !== null;
  const shownName = data.profile?.full_name || authName;

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const more: Partial<ClientProfileExtras> = {};
    if (hasExtras) for (const field of PROFILE_EXTRA_FIELDS) more[field] = extras[field].trim() || null;
    void save.run(
      () => updateClientProfile(userId, { full_name: name.trim(), phone: phone.trim() || null, ...more }),
      tr("تم حفظ بياناتك.", "Your details were saved."),
    );
  };

  const extraFields: { key: ProfileExtraField; label: string; type: string; ltr: boolean }[] = [
    { key: "whatsapp", label: tr("رقم واتساب", "WhatsApp number"), type: "tel", ltr: true },
    { key: "company_name", label: tr("اسم الشركة (إن وجد)", "Company name (if any)"), type: "text", ltr: false },
    { key: "job_title", label: tr("المسمى الوظيفي", "Job title"), type: "text", ltr: false },
    { key: "country", label: tr("الدولة", "Country"), type: "text", ltr: false },
    { key: "city", label: tr("المدينة", "City"), type: "text", ltr: false },
    { key: "website_url", label: tr("رابط موقعك الحالي", "Your current website"), type: "url", ltr: true },
  ];
  const counts = [
    [tr("الطلبات", "Requests"), data.requests.length, "requests"],
    [tr("المشروعات", "Projects"), data.projects.length, "projects"],
    [tr("المدفوعات", "Payments"), data.payments.length, "billing"],
    [tr("التقييمات", "Reviews"), data.reviews.length, "reviews"],
  ] as const;
  const facts = [
    [tr("رقم العميل", "Client number"), clientNumber(userId)],
    [tr("البريد الإلكتروني", "Email"), email],
    [tr("عضو منذ", "Member since"), day(data.profile?.created_at)],
  ] as const;

  return (
    <div className="mx-auto grid max-w-[1500px] gap-5">
      <section className="grid gap-4 rounded-2xl border border-white/[0.08] bg-gradient-to-l from-[#17112f] via-[#11182a] to-[#0d1b29] p-5 sm:grid-cols-[auto_minmax(0,1fr)_auto] sm:items-center sm:p-7">
        {data.profile?.avatar_url ? (
          <img src={data.profile.avatar_url} alt="" className="size-20 rounded-2xl border-2 border-[#64d9ff]/40 object-cover" />
        ) : (
          <div className="grid size-20 place-items-center rounded-2xl border-2 border-[#64d9ff]/40 bg-gradient-to-br from-[#7d66ff] to-[#2bb9de] text-3xl font-black">
            {shownName.trim().charAt(0).toUpperCase()}
          </div>
        )}
        <div className="min-w-0">
          <h2 className="truncate text-2xl font-extrabold">{shownName}</h2>
          <p dir="ltr" className="mt-1 truncate text-start text-sm text-slate-400">{email}</p>
          <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
            <span dir="ltr" className="rounded-full border border-[#64d9ff]/25 bg-[#64d9ff]/10 px-2.5 py-1 font-bold text-[#8fe3ff]">
              {clientNumber(userId)}
            </span>
            {data.profile?.account_status ? <StatusPill value={data.profile.account_status} /> : null}
          </div>
        </div>
        <button onClick={() => setActive("new-request")} className={primary}>
          {tr("طلب خدمة جديدة", "New service request")}
        </button>
      </section>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {counts.map(([label, count, section]) => (
          <button
            key={section}
            onClick={() => setActive(section)}
            className="rounded-2xl border border-white/[0.07] bg-white/[0.035] p-4 text-start hover:border-[#64d9ff]/25"
          >
            <div className="text-2xl font-extrabold text-[#75daf8]">{count}</div>
            <div className="mt-1 text-sm text-slate-300">{label}</div>
          </button>
        ))}
      </div>

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <form onSubmit={submit} className={`${card} mx-0 grid w-full gap-6`}>
          <div>
            <h3 className="text-lg font-bold">{tr("البيانات الأساسية", "Basic details")}</h3>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <label className="grid gap-2 text-sm">
                {tr("الاسم الكامل", "Full name")}
                <input required maxLength={120} value={name} onChange={(e) => setName(e.target.value)} className={input} />
              </label>
              <label className="grid gap-2 text-sm">
                {tr("رقم الهاتف", "Phone number")}
                <input type="tel" dir="ltr" maxLength={30} value={phone} onChange={(e) => setPhone(e.target.value)} className={input} />
              </label>
            </div>
          </div>
          {hasExtras ? (
            <div className="border-t border-white/[0.07] pt-6">
              <h3 className="text-lg font-bold">{tr("بيانات التواصل والعمل", "Contact and work details")}</h3>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                {extraFields.map((field) => (
                  <label key={field.key} className="grid gap-2 text-sm">
                    {field.label}
                    <input
                      type={field.type}
                      maxLength={200}
                      value={extras[field.key]}
                      onChange={(e) => setExtras((old) => ({ ...old, [field.key]: e.target.value }))}
                      className={input}
                      {...(field.ltr ? { dir: "ltr" } : {})}
                    />
                  </label>
                ))}
              </div>
            </div>
          ) : null}
          <FormStatus error={save.error} done={save.done} />
          <button type="submit" disabled={save.saving || !name.trim()} className={`${primary} sm:w-fit`}>
            {save.saving ? tr("جارٍ الحفظ...", "Saving...") : tr("حفظ التغييرات", "Save changes")}
          </button>
        </form>

        <div className="grid gap-5">
          <section className={`${card} mx-0 w-full`}>
            <h3 className="text-lg font-bold">{tr("معلومات الحساب", "Account information")}</h3>
            <dl className="mt-4 divide-y divide-white/[0.06] text-sm">
              {facts.map(([label, value]) => (
                <div key={label} className="grid grid-cols-[auto_minmax(0,1fr)] gap-4 py-3">
                  <dt className="text-slate-400">{label}</dt>
                  <dd dir="ltr" className="truncate text-end font-semibold">{value}</dd>
                </div>
              ))}
            </dl>
          </section>
          <section className={`${card} mx-0 w-full`}>
            <h3 className="text-lg font-bold">{tr("الأمان", "Security")}</h3>
            <p className="mt-2 text-sm leading-7 text-slate-400">
              {tr("غيّر كلمة المرور من صفحة الإعدادات للحفاظ على أمان حسابك.", "Change your password from Settings to keep your account safe.")}
            </p>
            <button onClick={() => setActive("settings")} className={`${outline} mt-4`}>
              <KeyRound className="size-4" />
              {tr("تغيير كلمة المرور", "Change password")}
            </button>
          </section>
        </div>
      </div>
    </div>
  );
}

export function MessagesSection({
  data,
  userId,
  error,
  onChanged,
  setActive,
  authName,
}: SectionProps & { setActive: (value: string) => void; authName: string }) {
  const { tr } = usePrefs();
  const threads = useMemo(() => buildClientThreads(data), [data]);
  const [openKey, setOpenKey] = useState("");
  const [query, setQuery] = useState("");
  const [body, setBody] = useState("");
  const save = useSave(onChanged);
  const open = threads.find((t) => t.key === openKey) ?? threads[0];
  const myName = data.profile?.full_name || authName;
  const q = query.trim().toLowerCase();
  const visible = q
    ? threads.filter(
        (t) =>
          t.title.toLowerCase().includes(q) ||
          t.number.toLowerCase().includes(q) ||
          t.messages.some((m) => m.body.toLowerCase().includes(q)),
      )
    : threads;

  const send = async () => {
    if (!open || !body.trim()) return;
    const sent = await save.run(
      () => sendClientMessage(userId, open.kind === "project" ? { project_id: open.id } : { request_id: open.id }, body.trim()),
      "",
    );
    if (sent) setBody("");
  };

  if (!open) {
    return (
      <section className={card}>
        <h2 className="text-xl font-bold">{tr("المحادثات", "Messages")}</h2>
        <p className="mt-3 max-w-2xl text-sm leading-7 text-slate-400">
          {tr(
            "المحادثات مرتبطة بطلباتك ومشروعاتك. أرسل طلب خدمة أولًا لتبدأ المحادثة مع فريقنا.",
            "Messages belong to your requests and projects. Send a service request first to start talking to our team.",
          )}
        </p>
        <button onClick={() => setActive("new-request")} className={`${primary} mt-4`}>
          {tr("طلب خدمة جديدة", "New service request")}
        </button>
      </section>
    );
  }

  return (
    <div className="mx-auto grid max-w-[1500px] items-start gap-5 lg:grid-cols-[320px_minmax(0,1fr)]">
      <section className={`${card} mx-0 w-full`}>
        <h2 className="font-bold">{tr("محادثاتي", "My conversations")}</h2>
        <label className="relative mt-3 block">
          <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-slate-500" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={tr("ابحث في المحادثات", "Search conversations")}
            aria-label={tr("ابحث في المحادثات", "Search conversations")}
            className={`${input} ps-9`}
          />
        </label>
        <div className="mt-3 max-h-[26vh] space-y-2 overflow-y-auto pe-1 [scrollbar-width:thin] lg:max-h-[58vh]">
          {visible.length === 0 ? (
            <p className="rounded-xl bg-white/[0.03] p-4 text-sm text-slate-400">{tr("لا توجد نتائج.", "No results.")}</p>
          ) : null}
          {visible.map((t) => {
            const last = t.messages.at(-1);
            return (
              <button
                key={t.key}
                onClick={() => setOpenKey(t.key)}
                aria-current={t.key === open.key}
                className={`w-full rounded-xl border p-3 text-start transition ${t.key === open.key ? "border-[#64d9ff]/30 bg-[#64d9ff]/10" : "border-white/[0.06] bg-[#0d1120] hover:border-white/15"}`}
              >
                <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2">
                  <span className="truncate text-sm font-bold">{t.title}</span>
                  <span className="rounded-full bg-white/[0.06] px-2 py-0.5 text-[10px] text-slate-300">
                    {t.kind === "project" ? tr("مشروع", "Project") : tr("طلب", "Request")}
                  </span>
                </div>
                <p className="mt-1 truncate text-xs text-slate-500">
                  {last ? last.body : tr("لا توجد رسائل بعد", "No messages yet")}
                </p>
              </button>
            );
          })}
        </div>
      </section>

      <section className="w-full overflow-hidden rounded-2xl border border-white/[0.07] bg-white/[0.025]">
        <header className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 border-b border-white/[0.07] p-4 sm:px-5">
          <div className="min-w-0">
            <h2 className="truncate font-bold">{open.title}</h2>
            <p dir="ltr" className="mt-0.5 truncate text-start text-xs text-slate-500">{open.number}</p>
          </div>
          <span className="rounded-full bg-white/[0.06] px-2.5 py-1 text-xs text-slate-300">
            {open.kind === "project" ? tr("مشروع", "Project") : tr("طلب", "Request")}
          </span>
        </header>
        {error ? <p className="border-b border-white/[0.07] bg-white/[0.04] p-3 text-sm text-slate-300">{error}</p> : null}
        <ChatScroll count={open.messages.length}>
          {open.messages.length === 0 ? (
            <p className="grid h-full place-items-center text-center text-sm text-slate-500">
              {tr("اكتب أول رسالة لفريقنا بخصوص هذا العمل.", "Write your first message to our team about this work.")}
            </p>
          ) : (
            open.messages.map((m) => {
              const role = messageRole(m.sender_id, userId);
              return (
                <ChatBubble
                  key={m.id}
                  role={role}
                  own={role === "client"}
                  name={myName}
                  body={m.body}
                  time={m.created_at}
                  read={m.is_read === true}
                />
              );
            })
          )}
        </ChatScroll>
        {save.error ? <p role="alert" className="px-4 pb-2 text-sm text-red-300">{save.error}</p> : null}
        <ChatComposer
          value={body}
          onChange={setBody}
          onSubmit={() => void send()}
          sending={save.saving}
          placeholder={tr("اكتب رسالتك هنا...", "Write your message here...")}
        />
      </section>
    </div>
  );
}

export function ReviewsSection({ data, userId, error, onChanged }: SectionProps) {
  const { tr } = usePrefs();
  const open = reviewableProjects(data.projects, data.reviews);
  const [projectId, setProjectId] = useState(open[0]?.id ?? "");
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const save = useSave(onChanged);
  const selected = open.some((p) => p.id === projectId) ? projectId : (open[0]?.id ?? "");
  const titleOf = (id: string) => data.projects.find((p) => p.id === id)?.title ?? "";

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!selected) return;
    const sent = await save.run(
      () => createClientReview(userId, selected, rating, comment.trim() || null),
      tr("شكرًا لك! سيظهر تقييمك في الموقع بعد اعتماده.", "Thank you! Your review appears on the site once approved."),
    );
    if (sent) setComment("");
  };

  return (
    <div className="mx-auto grid max-w-[1500px] gap-5">
      <section className={card}>
        <h2 className="text-xl font-bold">{tr("أضف تقييمك", "Add your review")}</h2>
        {open.length === 0 ? (
          <>
            <FormStatus error={null} done={save.done} />
            <p className="mt-4 rounded-xl bg-white/[0.03] p-5 text-sm text-slate-400">
              {data.projects.length === 0
                ? tr("يمكنك تقييم تجربتك بعد بدء أول مشروع لك معنا.", "You can review your experience once your first project with us starts.")
                : tr("قيّمت كل مشروعاتك. شكرًا لك!", "You have reviewed all your projects. Thank you!")}
            </p>
          </>
        ) : (
          <form onSubmit={(e) => void submit(e)} className="mt-4 grid gap-4">
            <label className="grid gap-2 text-sm">
              {tr("المشروع", "Project")}
              <select value={selected} onChange={(e) => setProjectId(e.target.value)} className={input}>
                {open.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title}
                  </option>
                ))}
              </select>
            </label>
            <div className="grid gap-2 text-sm">
              <span>{tr("التقييم", "Rating")}</span>
              <div className="flex gap-1" dir="ltr">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setRating(n)}
                    aria-label={tr(`${n} من 5`, `${n} out of 5`)}
                    aria-pressed={rating === n}
                    className="grid size-10 place-items-center rounded-lg hover:bg-white/[0.06]"
                  >
                    <Star className={`size-6 ${n <= rating ? "fill-[#f6c453] text-[#f6c453]" : "text-slate-600"}`} />
                  </button>
                ))}
              </div>
            </div>
            <label className="grid gap-2 text-sm">
              {tr("رأيك (اختياري)", "Your comment (optional)")}
              <textarea rows={4} maxLength={2000} value={comment} onChange={(e) => setComment(e.target.value)} className={area} />
            </label>
            <FormStatus error={save.error} done={save.done} />
            <button type="submit" disabled={save.saving} className={primary}>
              {save.saving ? tr("جارٍ الإرسال...", "Submitting...") : tr("إرسال التقييم", "Submit review")}
            </button>
          </form>
        )}
      </section>
      <DataPage title={tr("تقييماتي", "My reviews")} empty={tr("لم تضف أي تقييم بعد.", "You have not added a review yet.")} error={error}>
        {data.reviews.map((review) => (
          <DataRow
            key={review.id}
            title={`${review.rating} / 5 · ${titleOf(review.project_id)}`}
            detail={review.comment ?? ""}
            status={review.is_approved ? tr("معتمد", "Approved") : tr("قيد المراجعة", "Under review")}
            date={review.created_at}
          />
        ))}
      </DataPage>
    </div>
  );
}

export function SupportSection({
  data,
  userId,
  error,
  onChanged,
  setActive,
}: SectionProps & { setActive: (value: string) => void }) {
  const { tr } = usePrefs();
  const [projectId, setProjectId] = useState(data.projects[0]?.id ?? "");
  const [description, setDescription] = useState("");
  const save = useSave(onChanged);
  const selected = data.projects.some((p) => p.id === projectId) ? projectId : (data.projects[0]?.id ?? "");
  const titleOf = (id: string) => data.projects.find((p) => p.id === id)?.title ?? "";
  const openCount = data.revisions.filter((r) => r.status !== "done" && r.status !== "rejected").length;

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!selected || !description.trim()) return;
    const sent = await save.run(
      () => createClientRevision(userId, selected, description.trim()),
      tr("تم إرسال طلب التعديل.", "Your change request was sent."),
    );
    if (sent) setDescription("");
  };

  return (
    <div className="mx-auto grid max-w-[1500px] items-start gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
      <div className="grid gap-5">
        <section className={`${card} mx-0 w-full`}>
          <h2 className="text-xl font-bold">{tr("طلب تعديل على مشروع", "Request a change to a project")}</h2>
          {error ? <p className="mt-4 rounded-xl border border-white/10 bg-white/[0.04] p-3 text-sm text-slate-300">{error}</p> : null}
          {data.projects.length === 0 ? (
            <p className="mt-3 text-sm leading-7 text-slate-400">
              {tr(
                "طلبات التعديل تُفتح بعد بدء أول مشروع لك. حتى ذلك الحين راسلنا من المحادثات أو بالبريد.",
                "Change requests open once your first project starts. Until then, reach us through messages or email.",
              )}
            </p>
          ) : (
            <form onSubmit={(e) => void submit(e)} className="mt-4 grid gap-4">
              <label className="grid gap-2 text-sm sm:max-w-md">
                {tr("المشروع", "Project")}
                <select value={selected} onChange={(e) => setProjectId(e.target.value)} className={input}>
                  {data.projects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.title}
                    </option>
                  ))}
                </select>
              </label>
              <label className="grid gap-2 text-sm">
                {tr("التعديل المطلوب", "What should change")}
                <textarea required rows={4} maxLength={4000} value={description} onChange={(e) => setDescription(e.target.value)} className={area} />
              </label>
              <FormStatus error={save.error} done={save.done} />
              <button type="submit" disabled={save.saving || !description.trim()} className={`${primary} sm:w-fit`}>
                <Send className="size-4" />
                {save.saving ? tr("جارٍ الإرسال...", "Sending...") : tr("إرسال طلب التعديل", "Send change request")}
              </button>
            </form>
          )}
        </section>

        <section className={`${card} mx-0 w-full`}>
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-xl font-bold">{tr("طلبات التعديل السابقة", "Your change requests")}</h2>
            <span className="rounded-full bg-white/[0.06] px-2.5 py-1 text-xs text-slate-300">{data.revisions.length}</span>
          </div>
          <div className="mt-4 space-y-3">
            {data.revisions.length === 0 ? (
              <p className="rounded-xl bg-white/[0.03] p-5 text-sm text-slate-400">{tr("لا توجد طلبات تعديل.", "No change requests.")}</p>
            ) : null}
            {data.revisions.map((revision) => (
              <article key={revision.id} className="rounded-xl border border-white/[0.06] bg-[#0d1120] p-4">
                <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
                  <div className="min-w-0">
                    <h3 className="truncate text-sm font-bold">{titleOf(revision.project_id) || tr("مشروع", "Project")}</h3>
                    <time className="mt-1 block text-xs text-slate-500">{day(revision.created_at)}</time>
                  </div>
                  <StatusPill value={revision.status} />
                </div>
                <p className="mt-3 rounded-xl border border-[#64d9ff]/20 bg-[#64d9ff]/[0.07] p-3 text-sm leading-7 break-words whitespace-pre-wrap">
                  {revision.description}
                </p>
                {revision.admin_response ? (
                  <div className="mt-3 rounded-xl border border-[#8b6cff]/35 bg-[#7b61ff]/15 p-3">
                    <div className="flex items-center gap-2">
                      <LogoMark className="size-7 rounded-lg" />
                      <span className="text-xs font-bold text-[#cfc4ff]">{tr(`فريق ${BRAND}`, `${BRAND} team`)}</span>
                      <AdminBadge />
                    </div>
                    <p className="mt-2 text-sm leading-7 break-words whitespace-pre-wrap">{revision.admin_response}</p>
                  </div>
                ) : null}
              </article>
            ))}
          </div>
        </section>
      </div>

      <aside className="grid gap-5">
        <section className={`${card} mx-0 w-full`}>
          <h2 className="text-lg font-bold">{tr("تواصل مع الدعم", "Contact support")}</h2>
          <p className="mt-2 text-sm leading-7 text-slate-400">
            {tr("راسلنا في أي وقت وسنرد عليك في أقرب فرصة.", "Write to us any time and we will get back to you soon.")}
          </p>
          <div className="mt-4 grid gap-3">
            <button onClick={() => setActive("messages")} className={primary}>
              <MessageCircle className="size-4" />
              {tr("فتح المحادثات", "Open messages")}
            </button>
            <a href={`mailto:${CONTACT_EMAIL}`} dir="ltr" className={`${outline} justify-center text-[#86e2ff]`}>
              <Mail className="size-4" />
              <span className="truncate">{CONTACT_EMAIL}</span>
            </a>
          </div>
        </section>
        <section className={`${card} mx-0 w-full`}>
          <h2 className="text-lg font-bold">{tr("ملخص", "Summary")}</h2>
          <dl className="mt-3 divide-y divide-white/[0.06] text-sm">
            <div className="flex items-center justify-between py-3">
              <dt className="text-slate-400">{tr("طلبات مفتوحة", "Open requests")}</dt>
              <dd className="font-bold text-[#75daf8]">{openCount}</dd>
            </div>
            <div className="flex items-center justify-between py-3">
              <dt className="text-slate-400">{tr("إجمالي الطلبات", "All requests")}</dt>
              <dd className="font-bold">{data.revisions.length}</dd>
            </div>
          </dl>
        </section>
      </aside>
    </div>
  );
}

export function ReferralSection() {
  const { tr } = usePrefs();
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(window.location.origin);
      setCopied(true);
    } catch (cause) {
      console.error("[client portal] copy failed", cause);
    }
  };
  return (
    <section className={card}>
      <h2 className="text-xl font-bold">{tr("دعوة صديق", "Invite a friend")}</h2>
      <p className="mt-2 text-sm text-slate-400">
        {tr(
          "انسخ رابط الموقع وشاركه مع من يحتاج موقعًا أو متجرًا إلكترونيًا.",
          "Copy the site link and share it with anyone who needs a website or online store.",
        )}
      </p>
      <button onClick={() => void copy()} className={`${primary} mt-5`}>
        {copied ? <Check className="size-4" /> : <Copy className="size-4" />}
        {copied ? tr("تم نسخ الرابط", "Link copied") : tr("نسخ رابط الموقع", "Copy site link")}
      </button>
    </section>
  );
}

export function SettingsSection() {
  const { tr, lang, theme, toggleLang, toggleTheme } = usePrefs();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [mismatch, setMismatch] = useState(false);
  const save = useSave(() => {});

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setMismatch(password !== confirm);
    if (password !== confirm) return;
    const changed = await save.run(async () => {
      if (!supabase) throw new Error("Supabase is not configured.");
      const { error } = await supabase.auth.updateUser({ password });
      if (error) throw new Error(error.message);
    }, tr("تم تغيير كلمة المرور.", "Your password was changed."));
    if (changed) {
      setPassword("");
      setConfirm("");
    }
  };

  return (
    <div className="mx-auto grid max-w-[1500px] items-start gap-5 lg:grid-cols-2">
      <section className={`${card} mx-0 w-full`}>
        <h2 className="text-xl font-bold">{tr("المظهر واللغة", "Appearance and language")}</h2>
        <div className="mt-4 flex flex-wrap gap-3">
          <button onClick={toggleLang} className="inline-flex h-11 items-center gap-2 rounded-xl border border-white/10 px-4 text-sm">
            <Languages className="size-4" />
            {lang === "ar" ? "English" : "العربية"}
          </button>
          <button onClick={toggleTheme} className="inline-flex h-11 items-center gap-2 rounded-xl border border-white/10 px-4 text-sm">
            {theme === "dark" ? <Sun className="size-4" /> : <Moon className="size-4" />}
            {theme === "dark" ? tr("الوضع الفاتح للموقع", "Light site theme") : tr("الوضع الداكن للموقع", "Dark site theme")}
          </button>
        </div>
      </section>
      <section className={`${card} mx-0 w-full`}>
        <h2 className="text-xl font-bold">{tr("تغيير كلمة المرور", "Change password")}</h2>
        <form onSubmit={(e) => void submit(e)} className="mt-4 grid gap-4">
          <label className="grid gap-2 text-sm">
            {tr("كلمة المرور الجديدة", "New password")}
            <PasswordInput required minLength={8} autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} className={input} />
          </label>
          <label className="grid gap-2 text-sm">
            {tr("تأكيد كلمة المرور", "Confirm password")}
            <PasswordInput required minLength={8} autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} className={input} />
          </label>
          <FormStatus
            error={mismatch ? tr("كلمتا المرور غير متطابقتين.", "The passwords do not match.") : save.error}
            done={save.done}
          />
          <button type="submit" disabled={save.saving} className={primary}>
            {save.saving ? tr("جارٍ الحفظ...", "Saving...") : tr("تغيير كلمة المرور", "Change password")}
          </button>
        </form>
      </section>
    </div>
  );
}

export function ApproveDeliveryButton({ deliveryId, onChanged }: { deliveryId: string; onChanged: () => void }) {
  const { tr } = usePrefs();
  const save = useSave(onChanged);
  return (
    <div className="mt-2">
      <button
        disabled={save.saving}
        onClick={() => void save.run(() => approveClientDelivery(deliveryId), "")}
        className="inline-flex h-9 items-center gap-2 rounded-lg border border-emerald-400/30 px-3 text-xs text-emerald-200 disabled:opacity-60"
      >
        <Check className="size-3.5" />
        {tr("الموافقة على التسليم", "Approve delivery")}
      </button>
      {save.error ? <p className="mt-2 text-xs text-red-300">{save.error}</p> : null}
    </div>
  );
}

export function MarkNotificationsReadButton({ userId, onChanged }: { userId: string; onChanged: () => void }) {
  const { tr } = usePrefs();
  const save = useSave(onChanged);
  return (
    <div className="mx-auto mb-3 flex max-w-[1500px] justify-end">
      <button
        disabled={save.saving}
        onClick={() => void save.run(() => markNotificationsRead(userId), "")}
        className="inline-flex h-9 items-center gap-2 rounded-lg border border-white/10 px-3 text-xs disabled:opacity-60"
      >
        <Check className="size-3.5" />
        {tr("تحديد الكل كمقروء", "Mark all as read")}
      </button>
    </div>
  );
}
