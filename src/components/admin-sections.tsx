import { Check, ExternalLink, EyeOff, Mail, Send, Star } from "lucide-react";
import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from "react";
import {
  addDelivery,
  addPayment,
  buildThreads,
  convertRequestToProject,
  markThreadRead,
  replyToThread,
  respondToRevision,
  setReviewApproved,
  updatePaymentStatus,
  updateProject,
  updateRequest,
  type AdminData,
  type AdminProject,
  type AdminRequest,
  type AdminRevision,
} from "@/lib/admin-data";
import { messageRole } from "@/lib/portal-data";
import { usePrefs } from "@/lib/preferences";
import {
  PAYMENT_METHODS,
  PAYMENT_STATUSES,
  PROJECT_STATUSES,
  REQUEST_STATUSES,
  REVISION_STATUSES,
  statusLabel,
} from "@/lib/status";
import { AdminBadge, ChatBubble, ChatComposer, ChatScroll } from "./chat";
import { area, card, FormStatus, input, primary, useSave } from "./portal-sections";
import { RequestDetailsView, RequestEditor, UploadLimitsCard } from "./request-form";

export type AdminSectionProps = { data: AdminData; adminId: string; refresh: () => void };

const sub = "rounded-xl border border-white/[0.06] bg-[#0d1120] p-4";
const ghost = "inline-flex h-9 items-center gap-2 rounded-lg border border-white/10 px-3 text-xs disabled:opacity-60";
const when = (value: string | null) => (value ? new Date(value).toLocaleString() : "—");
const numberOrNull = (value: string) => (value.trim() === "" || !Number.isFinite(Number(value)) ? null : Number(value));

function Badge({ value }: { value: string | null | undefined }) {
  const { pick } = usePrefs();
  return (
    <span className="shrink-0 rounded-full bg-[#7863ff]/10 px-2.5 py-1 text-xs text-[#c2baff]">
      {pick(statusLabel(value)) || "—"}
    </span>
  );
}

function Section({ title, count, children }: { title: string; count?: number; children: ReactNode }) {
  return (
    <section className={card}>
      <h2 className="text-xl font-bold">
        {title}
        {count !== undefined ? <span className="ms-2 text-sm font-normal text-slate-500">({count})</span> : null}
      </h2>
      <div className="mt-4 space-y-3">{children}</div>
    </section>
  );
}

function Empty({ children }: { children: ReactNode }) {
  return <p className="rounded-xl bg-white/[0.03] p-5 text-sm text-slate-400">{children}</p>;
}

function StatusSelect({
  value,
  options,
  onChange,
  label,
}: {
  value: string;
  options: readonly string[];
  onChange: (value: string) => void;
  label: string;
}) {
  const { pick } = usePrefs();
  const all = options.includes(value) || !value ? options : [value, ...options];
  return (
    <label className="grid gap-2 text-sm">
      {label}
      <select value={value} onChange={(e) => onChange(e.target.value)} className={input}>
        {all.map((option) => (
          <option key={option} value={option}>
            {pick(statusLabel(option))}
          </option>
        ))}
      </select>
    </label>
  );
}

function useClientName(data: AdminData) {
  const { tr } = usePrefs();
  return (id: string) => data.clients.find((c) => c.id === id)?.full_name || tr("عميل", "Client");
}

export function AdminOverview({ data, setActive }: AdminSectionProps & { setActive: (value: string) => void }) {
  const { tr } = usePrefs();
  const threads = useMemo(() => buildThreads(data), [data]);
  const clientName = useClientName(data);
  const stats = [
    [tr("العملاء", "Clients"), data.clients.length, "clients"],
    [tr("طلبات جديدة", "New requests"), data.requests.filter((r) => (r.status ?? "new") === "new").length, "requests"],
    [tr("مشروعات جارية", "Active projects"), data.projects.filter((p) => !["delivered", "completed"].includes(p.status ?? "")).length, "projects"],
    [tr("رسائل غير مقروءة", "Unread messages"), threads.reduce((sum, t) => sum + t.unread, 0), "messages"],
    [tr("طلبات تعديل معلّقة", "Open change requests"), data.revisions.filter((r) => (r.status ?? "pending") === "pending").length, "support"],
    [tr("تقييمات بانتظار الاعتماد", "Reviews awaiting approval"), data.reviews.filter((r) => r.is_approved !== true).length, "reviews"],
    [tr("مدفوعات بانتظار الدفع", "Payments awaiting payment"), data.payments.filter((p) => p.status === "pending_payment").length, "finance"],
    [tr("رسائل نموذج التواصل", "Contact form messages"), data.contacts.length, "inbox"],
  ] as const;
  return (
    <div className="mx-auto grid max-w-[1500px] gap-5">
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {stats.map(([label, count, section]) => (
          <button
            key={section}
            onClick={() => setActive(section)}
            className="rounded-2xl border border-white/[0.07] bg-white/[0.035] p-4 text-start hover:border-[#64d9ff]/30 sm:p-5"
          >
            <div className="text-2xl font-extrabold text-[#75daf8]">{count}</div>
            <div className="mt-2 text-sm text-slate-300">{label}</div>
          </button>
        ))}
      </div>
      <div className="grid gap-5 xl:grid-cols-2">
        <Section title={tr("أحدث الطلبات", "Latest requests")}>
          {data.requests.length ? (
            data.requests.slice(0, 5).map((r) => (
              <div key={r.id} className={`${sub} flex items-start justify-between gap-3`}>
                <div className="min-w-0">
                  <h3 className="truncate text-sm font-bold">{r.title}</h3>
                  <p className="mt-1 text-xs text-slate-500">
                    {clientName(r.client_id)} · {when(r.created_at)}
                  </p>
                </div>
                <Badge value={r.status} />
              </div>
            ))
          ) : (
            <Empty>{tr("لا توجد طلبات حتى الآن.", "No requests yet.")}</Empty>
          )}
        </Section>
        <Section title={tr("أحدث المحادثات", "Latest conversations")}>
          {threads.length ? (
            threads.slice(0, 5).map((t) => (
              <div key={t.key} className={`${sub} flex items-start justify-between gap-3`}>
                <div className="min-w-0">
                  <h3 className="truncate text-sm font-bold">{t.title}</h3>
                  <p className="mt-1 truncate text-xs text-slate-500">
                    {t.clientName} · {t.messages.at(-1)?.body}
                  </p>
                </div>
                {t.unread ? (
                  <span className="shrink-0 rounded-full bg-[#64d9ff]/15 px-2.5 py-1 text-xs text-[#86e2ff]">{t.unread}</span>
                ) : null}
              </div>
            ))
          ) : (
            <Empty>{tr("لا توجد رسائل حتى الآن.", "No messages yet.")}</Empty>
          )}
        </Section>
      </div>
    </div>
  );
}

export function AdminClients({ data }: AdminSectionProps) {
  const { tr } = usePrefs();
  return (
    <Section title={tr("العملاء", "Clients")} count={data.clients.length}>
      {data.clients.length ? (
        data.clients.map((c) => (
          <div key={c.id} className={`${sub} flex flex-wrap items-start justify-between gap-3`}>
            <div className="min-w-0">
              <h3 className="text-sm font-bold">{c.full_name}</h3>
              <p className="mt-1 text-xs text-slate-500" dir="ltr">
                {c.phone ?? "—"}
              </p>
              <p className="mt-2 text-xs text-slate-500">
                {tr("انضم", "Joined")} {when(c.created_at)} · {data.requests.filter((r) => r.client_id === c.id).length}{" "}
                {tr("طلب", "requests")} · {data.projects.filter((p) => p.client_id === c.id).length} {tr("مشروع", "projects")}
              </p>
            </div>
            <Badge value={c.account_status} />
          </div>
        ))
      ) : (
        <Empty>{tr("لا يوجد عملاء مسجّلون.", "No registered clients.")}</Empty>
      )}
    </Section>
  );
}

function RequestCard({ request, data, refresh }: { request: AdminRequest; data: AdminData; refresh: () => void }) {
  const { tr, pick } = usePrefs();
  const clientName = useClientName(data);
  const [status, setStatus] = useState(request.status ?? "new");
  const [price, setPrice] = useState(request.quoted_price?.toString() ?? "");
  const [days, setDays] = useState(request.quoted_days?.toString() ?? "");
  const [notes, setNotes] = useState(request.admin_notes ?? "");
  const [reason, setReason] = useState(request.rejection_reason ?? "");
  const save = useSave(refresh);
  const hasProject = data.projects.some((p) => p.request_id === request.id);

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void save.run(
      () =>
        updateRequest(request, {
          status,
          quoted_price: numberOrNull(price),
          quoted_days: numberOrNull(days),
          admin_notes: notes.trim() || null,
          rejection_reason: status === "rejected" ? reason.trim() || null : null,
        }),
      tr("تم حفظ الطلب.", "Request saved."),
    );
  };

  return (
    <article className={sub}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-sm font-bold">{request.title}</h3>
          <p className="mt-1 text-xs text-slate-500">
            {request.request_number} · {pick(statusLabel(request.site_type))} · {clientName(request.client_id)} · {when(request.created_at)}
          </p>
        </div>
        <Badge value={request.status} />
      </div>
      {request.description ? <p className="mt-3 text-sm whitespace-pre-wrap text-slate-300">{request.description}</p> : null}
      {request.budget_min !== null || request.budget_max !== null ? (
        <p className="mt-2 text-xs text-slate-400">
          {tr("ميزانية العميل:", "Client budget:")} {request.budget_min ?? "—"} – {request.budget_max ?? "—"} {request.currency ?? ""}
        </p>
      ) : null}
      <RequestDetailsView specs={request.specs} designPrefs={request.design_prefs} />
      <RequestEditor request={request} onSaved={refresh} />
      <form onSubmit={submit} className="mt-4 grid gap-3 sm:grid-cols-3">
        <StatusSelect label={tr("الحالة", "Status")} value={status} options={REQUEST_STATUSES} onChange={setStatus} />
        <label className="grid gap-2 text-sm">
          {tr("السعر المعروض", "Quoted price")}
          <input type="number" min="0" step="0.01" value={price} onChange={(e) => setPrice(e.target.value)} className={input} />
        </label>
        <label className="grid gap-2 text-sm">
          {tr("مدة التنفيذ (أيام)", "Delivery time (days)")}
          <input type="number" min="0" step="1" value={days} onChange={(e) => setDays(e.target.value)} className={input} />
        </label>
        <label className="grid gap-2 text-sm sm:col-span-3">
          {tr("ملاحظات داخلية", "Internal notes")}
          <textarea rows={2} maxLength={4000} value={notes} onChange={(e) => setNotes(e.target.value)} className={area} />
        </label>
        {status === "rejected" ? (
          <label className="grid gap-2 text-sm sm:col-span-3">
            {tr("سبب الرفض", "Rejection reason")}
            <textarea rows={2} maxLength={2000} value={reason} onChange={(e) => setReason(e.target.value)} className={area} />
          </label>
        ) : null}
        <div className="sm:col-span-3">
          <FormStatus error={save.error} done={save.done} />
        </div>
        <div className="flex flex-wrap gap-3 sm:col-span-3">
          <button type="submit" disabled={save.saving} className={primary}>
            {tr("حفظ", "Save")}
          </button>
          {hasProject ? null : (
            <button
              type="button"
              disabled={save.saving}
              onClick={() => void save.run(() => convertRequestToProject(request), tr("تم إنشاء المشروع.", "Project created."))}
              className="inline-flex h-11 items-center rounded-xl border border-white/10 px-4 text-sm disabled:opacity-60"
            >
              {tr("تحويل إلى مشروع", "Convert to project")}
            </button>
          )}
        </div>
      </form>
    </article>
  );
}

export function AdminRequests({ data, refresh }: AdminSectionProps) {
  const { tr } = usePrefs();
  return (
    <Section title={tr("الطلبات", "Requests")} count={data.requests.length}>
      <UploadLimitsCard />
      {data.requests.length ? (
        data.requests.map((r) => <RequestCard key={r.id} request={r} data={data} refresh={refresh} />)
      ) : (
        <Empty>{tr("لا توجد طلبات حتى الآن.", "No requests yet.")}</Empty>
      )}
    </Section>
  );
}

function ProjectCard({ project, data, refresh }: { project: AdminProject; data: AdminData; refresh: () => void }) {
  const { tr, pick } = usePrefs();
  const clientName = useClientName(data);
  const [status, setStatus] = useState(project.status ?? "waiting_start");
  const [progress, setProgress] = useState(String(project.progress ?? 0));
  const [due, setDue] = useState(project.due_date ?? "");
  const [preview, setPreview] = useState(project.preview_url ?? "");
  const [final, setFinal] = useState(project.final_url ?? "");
  const [type, setType] = useState<"draft" | "final">("draft");
  const [link, setLink] = useState("");
  const [notes, setNotes] = useState("");
  const save = useSave(refresh);
  const delivery = useSave(refresh);
  const deliveries = data.deliveries.filter((d) => d.project_id === project.id);

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void save.run(
      () =>
        updateProject(project, {
          status,
          progress: Math.min(100, Math.max(0, Math.round(Number(progress) || 0))),
          due_date: due || null,
          preview_url: preview.trim() || null,
          final_url: final.trim() || null,
        }),
      tr("تم حفظ المشروع.", "Project saved."),
    );
  };
  const submitDelivery = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const sent = await delivery.run(
      () => addDelivery(project, { version_type: type, preview_url: link.trim() || null, notes: notes.trim() || null }),
      tr("تم إرسال التسليم للعميل.", "Delivery sent to the client."),
    );
    if (sent) {
      setLink("");
      setNotes("");
    }
  };

  return (
    <article className={sub}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-sm font-bold">{project.title}</h3>
          <p className="mt-1 text-xs text-slate-500">
            {project.project_number} · {clientName(project.client_id)} · {when(project.created_at)}
          </p>
        </div>
        <Badge value={project.status} />
      </div>
      <form onSubmit={submit} className="mt-4 grid gap-3 sm:grid-cols-3">
        <StatusSelect label={tr("الحالة", "Status")} value={status} options={PROJECT_STATUSES} onChange={setStatus} />
        <label className="grid gap-2 text-sm">
          {tr("نسبة الإنجاز %", "Progress %")}
          <input type="number" min="0" max="100" value={progress} onChange={(e) => setProgress(e.target.value)} className={input} />
        </label>
        <label className="grid gap-2 text-sm">
          {tr("موعد التسليم", "Due date")}
          <input type="date" value={due} onChange={(e) => setDue(e.target.value)} className={input} />
        </label>
        <label className="grid gap-2 text-sm sm:col-span-3">
          {tr("رابط المعاينة", "Preview link")}
          <input type="url" dir="ltr" value={preview} onChange={(e) => setPreview(e.target.value)} className={input} />
        </label>
        <label className="grid gap-2 text-sm sm:col-span-3">
          {tr("الرابط النهائي", "Final link")}
          <input type="url" dir="ltr" value={final} onChange={(e) => setFinal(e.target.value)} className={input} />
        </label>
        <div className="sm:col-span-3">
          <FormStatus error={save.error} done={save.done} />
        </div>
        <button type="submit" disabled={save.saving} className={`${primary} sm:w-fit`}>
          {tr("حفظ", "Save")}
        </button>
      </form>

      <div className="mt-5 border-t border-white/[0.06] pt-4">
        <h4 className="text-sm font-bold">{tr("التسليمات", "Deliveries")}</h4>
        <ul className="mt-2 space-y-2 text-xs text-slate-400">
          {deliveries.map((d) => (
            <li key={d.id} className="flex flex-wrap items-center gap-2">
              <span>{pick(statusLabel(d.version_type))}</span>
              <span>· {when(d.created_at)}</span>
              <span>· {d.client_approved ? tr("وافق العميل", "Client approved") : tr("بانتظار العميل", "Awaiting client")}</span>
              {d.preview_url ? (
                <a href={d.preview_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[#75dafa]">
                  <ExternalLink className="size-3" /> {tr("فتح", "Open")}
                </a>
              ) : null}
            </li>
          ))}
          {deliveries.length === 0 ? <li>{tr("لا توجد تسليمات بعد.", "No deliveries yet.")}</li> : null}
        </ul>
        <form onSubmit={(e) => void submitDelivery(e)} className="mt-3 grid gap-3 sm:grid-cols-3">
          <StatusSelect label={tr("نوع التسليم", "Delivery type")} value={type} options={["draft", "final"]} onChange={(v) => setType(v === "final" ? "final" : "draft")} />
          <label className="grid gap-2 text-sm sm:col-span-2">
            {tr("رابط التسليم", "Delivery link")}
            <input type="url" dir="ltr" required value={link} onChange={(e) => setLink(e.target.value)} className={input} />
          </label>
          <label className="grid gap-2 text-sm sm:col-span-3">
            {tr("ملاحظات للعميل", "Notes for the client")}
            <textarea rows={2} maxLength={2000} value={notes} onChange={(e) => setNotes(e.target.value)} className={area} />
          </label>
          <div className="sm:col-span-3">
            <FormStatus error={delivery.error} done={delivery.done} />
          </div>
          <button type="submit" disabled={delivery.saving} className={`${ghost} h-11 sm:w-fit`}>
            <Send className="size-4" /> {tr("إرسال تسليم", "Send delivery")}
          </button>
        </form>
      </div>
    </article>
  );
}

export function AdminProjects({ data, refresh }: AdminSectionProps) {
  const { tr } = usePrefs();
  return (
    <Section title={tr("المشروعات", "Projects")} count={data.projects.length}>
      {data.projects.length ? (
        data.projects.map((p) => <ProjectCard key={p.id} project={p} data={data} refresh={refresh} />)
      ) : (
        <Empty>
          {tr(
            "لا توجد مشروعات. حوّل أي طلب إلى مشروع من قسم «الطلبات».",
            "No projects. Convert a request into a project from the Requests section.",
          )}
        </Empty>
      )}
    </Section>
  );
}

export function AdminMessages({ data, adminId, refresh }: AdminSectionProps) {
  const { tr } = usePrefs();
  const threads = useMemo(() => buildThreads(data), [data]);
  const [openKey, setOpenKey] = useState("");
  const [body, setBody] = useState("");
  const save = useSave(refresh);
  const open = threads.find((t) => t.key === openKey) ?? threads[0];
  const openThreadKey = open?.key ?? "";
  const unread = open?.unread ?? 0;

  // Opening a conversation marks the client's messages in it as read.
  useEffect(() => {
    if (!open || unread === 0) return;
    markThreadRead(open)
      .then(refresh)
      .catch((cause: unknown) => console.error("[admin] mark read failed", cause));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [openThreadKey, unread]);

  const submit = async () => {
    if (!open || !body.trim()) return;
    const sent = await save.run(() => replyToThread(adminId, open, body.trim()), "");
    if (sent) setBody("");
  };

  if (!open) {
    return (
      <Section title={tr("المحادثات", "Messages")}>
        <Empty>{tr("لم يرسل أي عميل رسالة بعد.", "No client has sent a message yet.")}</Empty>
      </Section>
    );
  }
  return (
    <div className="mx-auto grid max-w-[1500px] items-start gap-5 lg:grid-cols-[320px_minmax(0,1fr)]">
      <section className={`${card} mx-0 w-full`}>
        <h2 className="font-bold">{tr("المحادثات", "Conversations")}</h2>
        <div className="mt-3 max-h-[26vh] space-y-2 overflow-y-auto pe-1 [scrollbar-width:thin] lg:max-h-[62vh]">
          {threads.map((t) => (
            <button
              key={t.key}
              onClick={() => setOpenKey(t.key)}
              className={`w-full rounded-xl border p-3 text-start ${t.key === open.key ? "border-[#64d9ff]/30 bg-[#64d9ff]/10" : "border-white/[0.06] bg-[#0d1120]"}`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="truncate text-sm font-bold">{t.clientName || tr("عميل", "Client")}</span>
                {t.unread ? (
                  <span className="shrink-0 rounded-full bg-[#64d9ff]/20 px-2 py-0.5 text-[11px] text-[#86e2ff]">{t.unread}</span>
                ) : null}
              </div>
              <p className="mt-1 truncate text-xs text-slate-500">{t.title}</p>
            </button>
          ))}
        </div>
      </section>
      <section className="w-full overflow-hidden rounded-2xl border border-white/[0.07] bg-white/[0.025]">
        <header className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 border-b border-white/[0.07] p-4 sm:px-5">
          <div className="min-w-0">
            <h2 className="truncate font-bold">{open.title}</h2>
            <p className="mt-0.5 truncate text-xs text-slate-500">{open.clientName || tr("عميل", "Client")}</p>
          </div>
          <span className="rounded-full bg-white/[0.06] px-2.5 py-1 text-xs text-slate-300">
            {open.kind === "project" ? tr("مشروع", "Project") : tr("طلب", "Request")}
          </span>
        </header>
        <ChatScroll count={open.messages.length}>
          {open.messages.map((m) => {
            const role = messageRole(m.sender_id, open.clientId);
            return (
              <ChatBubble
                key={m.id}
                role={role}
                own={role === "admin"}
                name={open.clientName}
                body={m.body}
                time={m.created_at}
                read={m.is_read === true}
              />
            );
          })}
        </ChatScroll>
        {save.error ? <p role="alert" className="px-4 pb-2 text-sm text-red-300">{save.error}</p> : null}
        <ChatComposer
          value={body}
          onChange={setBody}
          onSubmit={() => void submit()}
          sending={save.saving}
          placeholder={tr("اكتب ردّك على العميل...", "Write your reply to the client...")}
        />
      </section>
    </div>
  );
}

function RevisionCard({ revision, data, refresh }: { revision: AdminRevision; data: AdminData; refresh: () => void }) {
  const { tr } = usePrefs();
  const clientName = useClientName(data);
  const [status, setStatus] = useState(revision.status ?? "pending");
  const [response, setResponse] = useState(revision.admin_response ?? "");
  const save = useSave(refresh);
  return (
    <article className={sub}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <p className="text-xs text-slate-500">
          {data.projects.find((p) => p.id === revision.project_id)?.title} · {clientName(revision.client_id)} · {when(revision.created_at)}
        </p>
        <Badge value={revision.status} />
      </div>
      <p className="mt-3 rounded-xl border border-[#64d9ff]/20 bg-[#64d9ff]/[0.07] p-3 text-sm leading-7 break-words whitespace-pre-wrap">{revision.description}</p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void save.run(() => respondToRevision(revision, status, response.trim() || null), tr("تم حفظ الرد.", "Response saved."));
        }}
        className="mt-4 grid gap-3 sm:grid-cols-3"
      >
        <StatusSelect label={tr("الحالة", "Status")} value={status} options={REVISION_STATUSES} onChange={setStatus} />
        <label className="grid gap-2 text-sm sm:col-span-2">
          <span className="flex items-center gap-2">
            {tr("ردّك على العميل", "Your response to the client")} <AdminBadge />
          </span>
          <textarea rows={2} maxLength={4000} value={response} onChange={(e) => setResponse(e.target.value)} className={area} />
        </label>
        <div className="sm:col-span-3">
          <FormStatus error={save.error} done={save.done} />
        </div>
        <button type="submit" disabled={save.saving} className={`${primary} sm:w-fit`}>
          {tr("حفظ", "Save")}
        </button>
      </form>
    </article>
  );
}

export function AdminSupport({ data, refresh }: AdminSectionProps) {
  const { tr } = usePrefs();
  return (
    <Section title={tr("طلبات التعديل", "Change requests")} count={data.revisions.length}>
      {data.revisions.length ? (
        data.revisions.map((r) => <RevisionCard key={r.id} revision={r} data={data} refresh={refresh} />)
      ) : (
        <Empty>{tr("لا توجد طلبات تعديل.", "No change requests.")}</Empty>
      )}
    </Section>
  );
}

export function AdminFinance({ data, refresh }: AdminSectionProps) {
  const { tr, pick } = usePrefs();
  const clientName = useClientName(data);
  const [projectId, setProjectId] = useState(data.projects[0]?.id ?? "");
  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState<string>("bank_transfer");
  const [status, setStatus] = useState<string>("pending_payment");
  const save = useSave(refresh);
  const rowSave = useSave(refresh);
  const project = data.projects.find((p) => p.id === projectId) ?? data.projects[0];
  const paid = data.payments.filter((p) => p.status === "paid").reduce((sum, p) => sum + Number(p.amount), 0);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const value = Number(amount);
    if (!project || !Number.isFinite(value) || value <= 0) return;
    const added = await save.run(() => addPayment(project, { amount: value, method, status }), tr("تم تسجيل الدفعة.", "Payment recorded."));
    if (added) setAmount("");
  };

  return (
    <div className="mx-auto grid max-w-[1500px] gap-5">
      <Section title={tr("تسجيل دفعة", "Record a payment")}>
        {project ? (
          <form onSubmit={(e) => void submit(e)} className="grid gap-3 sm:grid-cols-4">
            <label className="grid gap-2 text-sm">
              {tr("المشروع", "Project")}
              <select value={project.id} onChange={(e) => setProjectId(e.target.value)} className={input}>
                {data.projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title} · {clientName(p.client_id)}
                  </option>
                ))}
              </select>
            </label>
            <label className="grid gap-2 text-sm">
              {tr("المبلغ (جنيه)", "Amount (EGP)")}
              <input type="number" required min="0.01" step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} className={input} />
            </label>
            <StatusSelect label={tr("طريقة الدفع", "Method")} value={method} options={PAYMENT_METHODS} onChange={setMethod} />
            <StatusSelect label={tr("الحالة", "Status")} value={status} options={PAYMENT_STATUSES} onChange={setStatus} />
            <div className="sm:col-span-4">
              <FormStatus error={save.error} done={save.done} />
            </div>
            <button type="submit" disabled={save.saving} className={`${primary} sm:w-fit`}>
              {tr("تسجيل", "Record")}
            </button>
          </form>
        ) : (
          <Empty>{tr("أنشئ مشروعًا أولًا لتسجيل دفعة عليه.", "Create a project first to record a payment for it.")}</Empty>
        )}
      </Section>
      <Section title={tr("المدفوعات", "Payments")} count={data.payments.length}>
        <p className="text-sm text-slate-400">
          {tr("إجمالي المدفوع:", "Total paid:")} <span className="font-bold text-white">{paid}</span>
        </p>
        <FormStatus error={rowSave.error} done={null} />
        {data.payments.length ? (
          data.payments.map((p) => (
            <div key={p.id} className={`${sub} flex flex-wrap items-center justify-between gap-3`}>
              <div className="min-w-0">
                <h3 className="text-sm font-bold">
                  {p.amount} {p.currency ?? ""}
                </h3>
                <p className="mt-1 text-xs text-slate-500">
                  {data.projects.find((x) => x.id === p.project_id)?.title} · {clientName(p.client_id)} · {pick(statusLabel(p.method))} · {when(p.created_at)}
                </p>
              </div>
              <select
                aria-label={tr("حالة الدفعة", "Payment status")}
                value={p.status ?? "pending_payment"}
                disabled={rowSave.saving}
                onChange={(e) => void rowSave.run(() => updatePaymentStatus(p.id, e.target.value), "")}
                className={`${input} w-auto`}
              >
                {PAYMENT_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {pick(statusLabel(s))}
                  </option>
                ))}
              </select>
            </div>
          ))
        ) : (
          <Empty>{tr("لا توجد مدفوعات مسجّلة.", "No payments recorded.")}</Empty>
        )}
      </Section>
    </div>
  );
}

export function AdminReviews({ data, refresh }: AdminSectionProps) {
  const { tr } = usePrefs();
  const clientName = useClientName(data);
  const save = useSave(refresh);
  return (
    <Section title={tr("التقييمات", "Reviews")} count={data.reviews.length}>
      <p className="text-sm text-slate-400">
        {tr("التقييم المعتمد فقط يظهر للزوار في الموقع.", "Only approved reviews are shown to visitors on the site.")}
      </p>
      <FormStatus error={save.error} done={null} />
      {data.reviews.length ? (
        data.reviews.map((r) => (
          <div key={r.id} className={`${sub} flex flex-wrap items-start justify-between gap-3`}>
            <div className="min-w-0">
              <div className="flex items-center gap-1" dir="ltr" aria-label={`${r.rating} / 5`}>
                {[1, 2, 3, 4, 5].map((n) => (
                  <Star key={n} className={`size-4 ${n <= r.rating ? "fill-[#f6c453] text-[#f6c453]" : "text-slate-600"}`} />
                ))}
              </div>
              {r.comment ? <p className="mt-2 text-sm whitespace-pre-wrap">{r.comment}</p> : null}
              <p className="mt-2 text-xs text-slate-500">
                {clientName(r.client_id)} · {data.projects.find((p) => p.id === r.project_id)?.title} · {when(r.created_at)}
              </p>
            </div>
            <button disabled={save.saving} onClick={() => void save.run(() => setReviewApproved(r.id, r.is_approved !== true), "")} className={ghost}>
              {r.is_approved ? <EyeOff className="size-3.5" /> : <Check className="size-3.5" />}
              {r.is_approved ? tr("إخفاء من الموقع", "Hide from site") : tr("اعتماد ونشر", "Approve and publish")}
            </button>
          </div>
        ))
      ) : (
        <Empty>{tr("لا توجد تقييمات بعد.", "No reviews yet.")}</Empty>
      )}
    </Section>
  );
}

export function AdminInbox({ data }: AdminSectionProps) {
  const { tr } = usePrefs();
  return (
    <Section title={tr("رسائل نموذج التواصل", "Contact form messages")} count={data.contacts.length}>
      {data.contacts.length ? (
        data.contacts.map((c) => (
          <article key={c.id} className={sub}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <h3 className="text-sm font-bold">{c.subject || tr("بدون عنوان", "No subject")}</h3>
                <p className="mt-1 text-xs text-slate-500">
                  {c.name} · <span dir="ltr">{c.email}</span>
                  {c.phone ? (
                    <>
                      {" "}
                      · <span dir="ltr">{c.phone}</span>
                    </>
                  ) : null}{" "}
                  · {when(c.created_at)}
                </p>
              </div>
              <a href={`mailto:${c.email}?subject=${encodeURIComponent(`Re: ${c.subject ?? "AT_PLUS_1"}`)}`} className={ghost}>
                <Mail className="size-3.5" /> {tr("رد بالبريد", "Reply by email")}
              </a>
            </div>
            <p className="mt-3 text-sm whitespace-pre-wrap text-slate-300">{c.message}</p>
          </article>
        ))
      ) : (
        <Empty>{tr("لا توجد رسائل.", "No messages.")}</Empty>
      )}
    </Section>
  );
}
