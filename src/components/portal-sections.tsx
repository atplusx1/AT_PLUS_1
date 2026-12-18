import { Check, Copy, Languages, Moon, Send, Star, Sun } from "lucide-react";
import { Children, useState, type FormEvent, type ReactNode } from "react";
import { CONTACT_EMAIL } from "@/lib/config";
import {
  approveClientDelivery,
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

export const card = "mx-auto max-w-[1500px] rounded-2xl border border-white/[0.07] bg-white/[0.025] p-4 sm:p-6";
export const input =
  "h-11 w-full rounded-xl border border-white/10 bg-[#0d1120] px-3 text-sm outline-hidden focus:border-[#64d9ff]/50";
export const area =
  "w-full rounded-xl border border-white/10 bg-[#0d1120] p-3 text-sm outline-hidden focus:border-[#64d9ff]/50";
export const primary =
  "inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-gradient-to-l from-[#54bfff] to-[#7b61ff] px-5 text-sm font-bold disabled:opacity-60";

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

export function ProfileSection({
  data,
  userId,
  email,
  authName,
  onChanged,
}: Omit<SectionProps, "error"> & { email: string; authName: string }) {
  const { tr } = usePrefs();
  const [name, setName] = useState(data.profile?.full_name ?? authName);
  const [phone, setPhone] = useState(data.profile?.phone ?? "");
  const save = useSave(onChanged);

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void save.run(
      () => updateClientProfile(userId, { full_name: name.trim(), phone: phone.trim() || null }),
      tr("تم حفظ بياناتك.", "Your details were saved."),
    );
  };

  return (
    <section className={`${card} max-w-3xl`}>
      <h2 className="text-xl font-bold">{tr("الملف الشخصي", "Profile")}</h2>
      <p className="mt-2 text-sm text-slate-400">
        {tr("عضو منذ", "Member since")}{" "}
        {data.profile?.created_at ? new Date(data.profile.created_at).toLocaleDateString() : "—"}
      </p>
      <form onSubmit={submit} className="mt-6 grid gap-4">
        <label className="grid gap-2 text-sm">
          {tr("الاسم الكامل", "Full name")}
          <input required maxLength={120} value={name} onChange={(e) => setName(e.target.value)} className={input} />
        </label>
        <label className="grid gap-2 text-sm">
          {tr("رقم الهاتف", "Phone number")}
          <input type="tel" dir="ltr" maxLength={30} value={phone} onChange={(e) => setPhone(e.target.value)} className={input} />
        </label>
        <label className="grid gap-2 text-sm">
          {tr("البريد الإلكتروني", "Email")}
          <input readOnly dir="ltr" value={email} className={`${input} text-slate-400`} />
        </label>
        <FormStatus error={save.error} done={save.done} />
        <button type="submit" disabled={save.saving || !name.trim()} className={primary}>
          {save.saving ? tr("جارٍ الحفظ...", "Saving...") : tr("حفظ التغييرات", "Save changes")}
        </button>
      </form>
    </section>
  );
}

export function MessagesSection({
  data,
  userId,
  error,
  onChanged,
  setActive,
}: SectionProps & { setActive: (value: string) => void }) {
  const { tr } = usePrefs();
  const threads = [
    ...data.projects.map((p) => ({ key: `project:${p.id}`, label: `${p.title} · ${p.project_number}` })),
    ...data.requests.map((r) => ({ key: `request:${r.id}`, label: `${r.title} · ${r.request_number}` })),
  ];
  const [thread, setThread] = useState(threads[0]?.key ?? "");
  const [body, setBody] = useState("");
  const save = useSave(onChanged);
  const labelFor = (projectId: string | null, requestId: string | null) =>
    threads.find((t) => t.key === (projectId ? `project:${projectId}` : `request:${requestId ?? ""}`))?.label ?? "";

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const [kind, id] = thread.split(":");
    if (!id || !body.trim()) return;
    const sent = await save.run(
      () =>
        sendClientMessage(userId, kind === "project" ? { project_id: id } : { request_id: id }, body.trim()),
      tr("تم إرسال رسالتك.", "Your message was sent."),
    );
    if (sent) setBody("");
  };

  return (
    <div className="mx-auto grid max-w-[1500px] gap-5">
      <section className={card}>
        <h2 className="text-xl font-bold">{tr("رسالة جديدة", "New message")}</h2>
        {threads.length === 0 ? (
          <div className="mt-4 rounded-xl bg-white/[0.03] p-5 text-sm text-slate-400">
            <p>
              {tr(
                "المحادثات مرتبطة بطلباتك ومشروعاتك. أرسل طلب خدمة أولًا لتبدأ المحادثة مع فريقنا.",
                "Messages belong to your requests and projects. Send a service request first to start talking to our team.",
              )}
            </p>
            <button onClick={() => setActive("new-request")} className={`${primary} mt-4`}>
              {tr("طلب خدمة جديدة", "New service request")}
            </button>
          </div>
        ) : (
          <form onSubmit={(e) => void submit(e)} className="mt-4 grid gap-4">
            <label className="grid gap-2 text-sm">
              {tr("بخصوص", "About")}
              <select value={thread} onChange={(e) => setThread(e.target.value)} className={input}>
                {threads.map((t) => (
                  <option key={t.key} value={t.key}>
                    {t.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="grid gap-2 text-sm">
              {tr("الرسالة", "Message")}
              <textarea required rows={4} maxLength={4000} value={body} onChange={(e) => setBody(e.target.value)} className={area} />
            </label>
            <FormStatus error={save.error} done={save.done} />
            <button type="submit" disabled={save.saving || !body.trim()} className={primary}>
              <Send className="size-4" />
              {save.saving ? tr("جارٍ الإرسال...", "Sending...") : tr("إرسال", "Send")}
            </button>
          </form>
        )}
      </section>
      <DataPage
        title={tr("المحادثات", "Messages")}
        empty={tr("لا توجد رسائل حتى الآن.", "No messages yet.")}
        error={error}
      >
        {data.messages.map((message) => (
          <DataRow
            key={message.id}
            title={message.body}
            detail={labelFor(message.project_id, message.request_id)}
            status={message.sender_id === userId ? tr("أنت", "You") : tr("فريق AT_PLUS_1", "AT_PLUS_1 team")}
            date={message.created_at}
          />
        ))}
      </DataPage>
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
    <div className="mx-auto grid max-w-[1500px] gap-5">
      <section className={card}>
        <h2 className="text-xl font-bold">{tr("تواصل مع الدعم", "Contact support")}</h2>
        <p className="mt-2 text-sm text-slate-400">
          {tr("راسلنا في أي وقت وسنرد عليك في أقرب فرصة.", "Write to us any time and we will get back to you soon.")}
        </p>
        <div className="mt-4 flex flex-wrap gap-3">
          <a href={`mailto:${CONTACT_EMAIL}`} dir="ltr" className="inline-flex h-11 items-center rounded-xl border border-white/10 px-4 text-sm text-[#86e2ff]">
            {CONTACT_EMAIL}
          </a>
          <button onClick={() => setActive("messages")} className="inline-flex h-11 items-center rounded-xl border border-white/10 px-4 text-sm">
            {tr("فتح المحادثات", "Open messages")}
          </button>
        </div>
      </section>
      {data.projects.length > 0 ? (
        <section className={card}>
          <h2 className="text-xl font-bold">{tr("طلب تعديل على مشروع", "Request a change to a project")}</h2>
          <form onSubmit={(e) => void submit(e)} className="mt-4 grid gap-4">
            <label className="grid gap-2 text-sm">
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
            <button type="submit" disabled={save.saving || !description.trim()} className={primary}>
              {save.saving ? tr("جارٍ الإرسال...", "Sending...") : tr("إرسال طلب التعديل", "Send change request")}
            </button>
          </form>
        </section>
      ) : null}
      <DataPage title={tr("طلبات التعديل", "Change requests")} empty={tr("لا توجد طلبات تعديل.", "No change requests.")} error={error}>
        {data.revisions.map((revision) => (
          <DataRow
            key={revision.id}
            title={revision.description}
            detail={[titleOf(revision.project_id), revision.admin_response].filter(Boolean).join(" · ")}
            status={revision.status ?? ""}
            date={revision.created_at}
          />
        ))}
      </DataPage>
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
    <section className={`${card} max-w-3xl`}>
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
    <div className="mx-auto grid max-w-3xl gap-5">
      <section className={card}>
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
      <section className={card}>
        <h2 className="text-xl font-bold">{tr("تغيير كلمة المرور", "Change password")}</h2>
        <form onSubmit={(e) => void submit(e)} className="mt-4 grid gap-4">
          <label className="grid gap-2 text-sm">
            {tr("كلمة المرور الجديدة", "New password")}
            <input type="password" required minLength={8} autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} className={input} />
          </label>
          <label className="grid gap-2 text-sm">
            {tr("تأكيد كلمة المرور", "Confirm password")}
            <input type="password" required minLength={8} autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} className={input} />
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
