import { Ban, Check, Copy, Download, Eye, KeyRound, Link2, Link2Off, Pencil, Play, RefreshCw, Search, ShieldOff, UserPlus, X } from "lucide-react";
import { Bar, BarChart, CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from "react";
import {
  analytics,
  AUDIT_LABELS,
  claimLink,
  confirmCreatorPayment,
  createCreator,
  creatorError,
  creatorsCsv,
  detailCsv,
  loadAuditLogs,
  loadCreatorDetail,
  loadCreatorsAdmin,
  newCreatorAccess,
  PAYMENT_STATE_LABELS,
  PLATFORM_LABELS,
  PLATFORMS,
  referralLink,
  REQUEST_STATE_LABELS,
  revokeCreatorAccess,
  saveCreatorSettings,
  setCreatorLink,
  setCreatorStatus,
  setSaleCost,
  subscribeToCreators,
  suggestCodes,
  updateCreator,
  type AuditLog,
  type CreatorDetail,
  type CreatorInput,
  type CreatorRow,
  type CreatorSettings,
  type DetailPayment,
  type SeriesPoint,
} from "@/lib/creators";
import { usePrefs, type L } from "@/lib/preferences";
import { statusLabel } from "@/lib/status";
import { input, outline, primary } from "./portal-sections";
import { ActionStatus, chip, Empty, glass, num, Tabs, useWhen } from "./points-shared";

type Tab = "creators" | "analytics" | "new" | "audit" | "settings";
type Period = "all" | "7" | "30" | "90" | "custom";
type Loaded = Awaited<ReturnType<typeof loadCreatorsAdmin>>;

const small = "inline-flex h-9 items-center gap-1.5 rounded-lg border border-white/10 px-3 text-xs hover:bg-white/[0.05] disabled:opacity-50";
const th = "px-3 py-2 text-start text-xs font-medium whitespace-nowrap text-slate-400";
const td = "px-3 py-2.5 align-middle text-sm";
const tooltipStyle = { background: "#0b1130", border: "1px solid #2a3a78", borderRadius: 12, color: "#fff", fontSize: 12 };

function download(name: string, csv: string) {
  const url = URL.createObjectURL(new Blob([`\uFEFF${csv}`], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}

function useAction(onDone: () => void) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<L | null>(null);
  const [done, setDone] = useState<L | null>(null);
  const run = async <T,>(work: () => Promise<T>, success?: L): Promise<T | undefined> => {
    setBusy(true);
    setError(null);
    setDone(null);
    try {
      const result = await work();
      setDone(success ?? null);
      onDone();
      return result;
    } catch (cause) {
      console.error("[creators] action failed:", cause instanceof Error ? cause.message : cause);
      setError(creatorError(cause));
      return undefined;
    } finally {
      setBusy(false);
    }
  };
  return { busy, error, done, run, clear: () => (setError(null), setDone(null)) };
}
type Action = ReturnType<typeof useAction>;

function CopyButton({ value, label }: { value: string; label: string }) {
  const { tr } = usePrefs();
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={() => {
        void navigator.clipboard.writeText(value).then(() => {
          setCopied(true);
          setTimeout(() => setCopied(false), 1500);
        });
      }}
      aria-label={label}
      title={label}
      className="inline-flex h-8 shrink-0 items-center gap-1 rounded-lg border border-white/10 px-2 text-xs text-slate-200 hover:bg-white/[0.06]"
    >
      {copied ? <Check className="size-3.5 text-emerald-300" /> : <Copy className="size-3.5" />}
      {copied ? tr("تم النسخ", "Copied") : tr("نسخ", "Copy")}
    </button>
  );
}

function CopyRow({ label, value }: { label: string; value: string }) {
  const { tr } = usePrefs();
  return (
    <div className="grid gap-1 text-sm">
      <span className="text-xs text-slate-400">{label}</span>
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 rounded-xl border border-white/10 bg-[#0a1030] px-3 py-2">
        <bdi dir="ltr" className="min-w-0 truncate text-start font-mono text-xs text-[#8fe0ff]">{value}</bdi>
        <CopyButton value={value} label={tr(`نسخ ${label}`, `Copy ${label}`)} />
      </div>
    </div>
  );
}

function StatusChip({ tone, children }: { tone: "good" | "bad" | "warn" | "muted"; children: ReactNode }) {
  const tones = { good: "bg-emerald-400/10 text-emerald-200", bad: "bg-red-400/10 text-red-200", warn: "bg-amber-400/10 text-amber-200", muted: "bg-white/[0.06] text-slate-300" };
  return <span className={`${chip} whitespace-nowrap ${tones[tone]}`}>{children}</span>;
}

function Confirm({ title, body, confirmLabel, busy, onConfirm, onCancel }: { title: string; body: string; confirmLabel: string; busy: boolean; onConfirm: () => void; onCancel: () => void }) {
  const { tr } = usePrefs();
  return (
    <div className="fixed inset-0 z-[70] grid place-items-center bg-black/70 p-4" role="alertdialog" aria-modal="true" aria-label={title}>
      <div className="w-full max-w-md rounded-2xl border border-[#2a3a78] bg-[#0b1130] p-5 shadow-2xl">
        <h3 className="text-lg font-bold">{title}</h3>
        <p className="mt-2 text-sm leading-relaxed text-slate-300">{body}</p>
        <div className="mt-5 flex flex-wrap justify-end gap-2">
          <button type="button" onClick={onCancel} className={outline}>{tr("إلغاء", "Cancel")}</button>
          <button type="button" disabled={busy} onClick={onConfirm} className={primary}>{confirmLabel}</button>
        </div>
      </div>
    </div>
  );
}

/** The dashboard link is stored only as a hash, so this is the one time it can be shown. */
function OneTimeLink({ token, onClose }: { token: string; onClose: () => void }) {
  const { tr } = usePrefs();
  return (
    <div className="rounded-2xl border border-amber-300/30 bg-amber-300/[0.06] p-4" data-testid="one-time-link">
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm text-amber-100">
          {tr(
            "رابط لوحة المسوّق يظهر مرة واحدة فقط. انسخه الآن وأرسله للمسوّق؛ صالح 14 يومًا ويُستخدم مرة واحدة.",
            "The creator's dashboard link is shown only once. Copy it now and send it to the creator; it works for 14 days and can be used once.",
          )}
        </p>
        <button type="button" onClick={onClose} aria-label={tr("إخفاء", "Hide")} className="rounded-lg p-1 text-slate-300 hover:bg-white/10"><X className="size-4" /></button>
      </div>
      <div className="mt-3"><CopyRow label={tr("رابط اللوحة", "Dashboard link")} value={claimLink(window.location.origin, token)} /></div>
    </div>
  );
}

// ---------- add / edit form ----------
const EMPTY: CreatorInput = { name: "", social_url: "", platform: "tiktok", contact: "", discount: 10, commission: 10, days: 30, status: "active", discount_code: "", ref_code: "" };

function CreatorForm({ initial, mode, action, onSubmit, onCancel }: { initial: CreatorInput; mode: "create" | "edit"; action: Action; onSubmit: (value: CreatorInput) => void; onCancel?: () => void }) {
  const { tr, pick } = usePrefs();
  const [form, setForm] = useState(initial);
  const [discount, setDiscount] = useState(String(initial.discount));
  const [commission, setCommission] = useState(String(initial.commission));
  const [days, setDays] = useState(String(initial.days));
  // In a new creator the two codes follow the suggestion until the admin types their own.
  const [touched, setTouched] = useState({ code: mode === "edit", ref: mode === "edit" });
  const set = <K extends keyof CreatorInput>(key: K, value: CreatorInput[K]) => setForm((f) => ({ ...f, [key]: value }));
  const name = form.name.trim();

  useEffect(() => {
    if (mode !== "create" || (touched.code && touched.ref)) return;
    if (name.length < 2) {
      setForm((f) => ({ ...f, discount_code: touched.code ? f.discount_code : "", ref_code: touched.ref ? f.ref_code : "" }));
      return;
    }
    let live = true;
    const timer = setTimeout(() => {
      suggestCodes(name, Number(discount) || 0)
        .then((s) => {
          if (!live) return;
          setForm((f) => ({ ...f, discount_code: touched.code ? f.discount_code : (s.discount_code ?? ""), ref_code: touched.ref ? f.ref_code : (s.ref_code ?? "") }));
        })
        .catch((cause: unknown) => console.error("[creators] suggestion failed:", cause instanceof Error ? cause.message : cause));
    }, 400);
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [discount, mode, name, touched.code, touched.ref]);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    onSubmit({ ...form, name, discount: Number(discount), commission: Number(commission), days: Number(days), discount_code: form.discount_code.trim().toUpperCase(), ref_code: form.ref_code.trim().toUpperCase() });
  };
  const field = "grid gap-2 text-sm";

  return (
    <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label={mode === "create" ? tr("إضافة مسوّق جديد", "Add a new creator") : tr("تعديل المسوّق", "Edit creator")}>
      <label className={field}>
        {tr("اسم المسوّق", "Creator name")}
        <input required maxLength={80} value={form.name} onChange={(e) => set("name", e.target.value)} className={input} />
      </label>
      <label className={field}>
        {tr("رابط الحساب", "Account link")}
        <input dir="ltr" type="url" maxLength={300} placeholder="https://" value={form.social_url} onChange={(e) => set("social_url", e.target.value)} className={input} />
      </label>
      <label className={field}>
        {tr("المنصة", "Platform")}
        <select value={form.platform} onChange={(e) => set("platform", e.target.value)} className={input}>
          {PLATFORMS.map((p) => (
            <option key={p} value={p}>{pick(PLATFORM_LABELS[p] ?? { ar: p, en: p })}</option>
          ))}
        </select>
      </label>
      <label className={field}>
        {tr("الإيميل أو وسيلة التواصل", "Email or contact")}
        <input maxLength={160} value={form.contact} onChange={(e) => set("contact", e.target.value)} className={input} />
      </label>
      <label className={field}>
        {tr("نسبة الخصم %", "Discount %")}
        <input required type="number" min="0" max="100" step="0.01" value={discount} onChange={(e) => setDiscount(e.target.value)} className={input} />
      </label>
      <label className={field}>
        {tr("نسبة العمولة %", "Commission %")}
        <input required type="number" min="0" max="100" step="0.01" value={commission} onChange={(e) => setCommission(e.target.value)} className={input} />
      </label>
      <label className={field}>
        {tr("مدة الإحالة (يوم)", "Attribution period (days)")}
        <input required type="number" min="1" max="365" step="1" value={days} onChange={(e) => setDays(e.target.value)} className={input} />
      </label>
      {mode === "create" ? (
        <label className={field}>
          {tr("الحالة", "Status")}
          <select value={form.status} onChange={(e) => set("status", e.target.value)} className={input}>
            <option value="active">{tr("نشط", "Active")}</option>
            <option value="suspended">{tr("موقوف", "Suspended")}</option>
          </select>
        </label>
      ) : null}
      <label className={`${field} sm:col-span-1 xl:col-span-2`}>
        {tr("كود الخصم", "Discount code")}
        <input
          dir="ltr"
          required={mode === "edit"}
          maxLength={24}
          value={form.discount_code}
          onChange={(e) => {
            setTouched((t) => ({ ...t, code: true }));
            set("discount_code", e.target.value.toUpperCase());
          }}
          className={`${input} font-mono`}
        />
      </label>
      <label className={`${field} sm:col-span-1 xl:col-span-2`}>
        {tr("كود رابط الإحالة", "Referral link code")}
        <input
          dir="ltr"
          required={mode === "edit"}
          maxLength={20}
          value={form.ref_code}
          onChange={(e) => {
            setTouched((t) => ({ ...t, ref: true }));
            set("ref_code", e.target.value.toUpperCase());
          }}
          className={`${input} font-mono`}
        />
        {form.ref_code ? <bdi dir="ltr" className="truncate text-start text-xs text-slate-400">{referralLink(window.location.origin, form.ref_code)}</bdi> : null}
      </label>
      <div className="sm:col-span-2 xl:col-span-4"><ActionStatus action={action} /></div>
      <div className="flex flex-wrap gap-2 sm:col-span-2 xl:col-span-4">
        <button type="submit" disabled={action.busy} className={primary}>
          {mode === "create" ? tr("إنشاء المسوّق والكود والرابط", "Create creator, code and link") : tr("حفظ التعديلات", "Save changes")}
        </button>
        {onCancel ? <button type="button" onClick={onCancel} className={outline}>{tr("إلغاء", "Cancel")}</button> : null}
      </div>
    </form>
  );
}

// ---------- one creator ----------
function PaymentRow({ payment, action, onAskConfirm }: { payment: DetailPayment; action: Action; onAskConfirm: (p: DetailPayment) => void }) {
  const { tr, pick } = usePrefs();
  const when = useWhen();
  const [cost, setCost] = useState(payment.cost === null ? "" : String(payment.cost));
  const paid = payment.status === "paid";
  return (
    <tr className="border-t border-white/[0.06]">
      <td className={td}>{payment.client_name ?? "—"}<div className="text-xs text-slate-500">{payment.project ?? ""}</div></td>
      <td className={`${td} whitespace-nowrap font-bold`}>{num(Number(payment.amount))} {payment.currency ?? ""}</td>
      <td className={td}><StatusChip tone={paid ? "good" : payment.status === "pending_payment" ? "warn" : "muted"}>{pick(statusLabel(payment.status))}</StatusChip></td>
      <td className={`${td} text-xs text-slate-400`}>{paid ? `${when(payment.confirmed_at)}${payment.confirmed_by ? ` · ${payment.confirmed_by}` : ""}` : when(payment.created_at)}</td>
      <td className={`${td} whitespace-nowrap`}>{payment.commission_amount === null ? "—" : `${num(Number(payment.commission_amount))} (${Number(payment.commission_percent)}%)`}</td>
      <td className={td}>
        {payment.sale_status ? (
          <form
            className="flex items-center gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              void action.run(() => setSaleCost(payment.payment_id, Number(cost)), { ar: "تم حفظ تكلفة الخدمة.", en: "Service cost saved." });
            }}
          >
            <input type="number" required min="0" step="0.01" value={cost} onChange={(e) => setCost(e.target.value)} aria-label={tr("تكلفة الخدمة", "Service cost")} className={`${input} h-9 w-28`} />
            <button type="submit" disabled={action.busy} className={small}>{tr("حفظ", "Save")}</button>
          </form>
        ) : (
          <span className="text-xs text-slate-500">—</span>
        )}
      </td>
      <td className={td}>
        {paid ? null : (
          <button type="button" disabled={action.busy} onClick={() => onAskConfirm(payment)} className={`${small} border-emerald-300/30 text-emerald-200`}>
            <Check className="size-3.5" /> {tr("تأكيد الدفع", "Confirm payment")}
          </button>
        )}
      </td>
    </tr>
  );
}

function CreatorView({ row, settings, onBack, reload, version }: { row: CreatorRow; settings: CreatorSettings; onBack: () => void; reload: () => void; version: number }) {
  const { tr, pick } = usePrefs();
  const when = useWhen();
  const [detail, setDetail] = useState<CreatorDetail | null>(null);
  const [failed, setFailed] = useState(false);
  const [editing, setEditing] = useState(false);
  const [token, setToken] = useState<string | null>(null);
  const [payFilter, setPayFilter] = useState("all");
  const [ask, setAsk] = useState<{ kind: "pay"; payment: DetailPayment } | { kind: "regen" } | { kind: "revoke" } | null>(null);
  const [tick, setTick] = useState(0);
  const action = useAction(() => {
    setTick((t) => t + 1);
    reload();
  });
  const editAction = useAction(reload);

  useEffect(() => {
    let live = true;
    loadCreatorDetail(row.id)
      .then((d) => {
        if (!live) return;
        setDetail(d);
        setFailed(false);
      })
      .catch((cause: unknown) => {
        console.error("[creators] detail failed:", cause instanceof Error ? cause.message : cause);
        if (live) setFailed(true);
      });
    return () => {
      live = false;
    };
  }, [row.id, tick, version]);

  const origin = window.location.origin;
  const linkOff = row.link_revoked || (row.status === "suspended" && settings.suspend_disables_link);
  const codeOff = row.status === "suspended" && settings.suspend_disables_code;
  const customers = (detail?.customers ?? []).filter((c) => payFilter === "all" || c.payment_status === payFilter);
  const access = row.user_id
    ? tr(`مربوط بحساب: ${detail?.account_name ?? "…"}`, `Linked to account: ${detail?.account_name ?? "…"}`)
    : detail?.access.pending
      ? tr(`رابط دعوة لم يُستخدم، ينتهي ${when(detail.access.expires_at ?? null)}`, `Unused invite link, expires ${when(detail.access.expires_at ?? null)}`)
      : tr("لا يوجد وصول للوحة", "No dashboard access");

  return (
    <div className="grid gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button type="button" onClick={onBack} className={outline}>{tr("→ كل المسوّقين", "← All creators")}</button>
        <button type="button" disabled={!detail} onClick={() => detail && download(`creator-${row.ref_code}.csv`, detailCsv(detail))} className={outline}>
          <Download className="size-4" /> {tr("تصدير تقرير المسوّق", "Export creator report")}
        </button>
      </div>

      <section className={glass}>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="truncate text-xl font-bold">{row.name}</h2>
            <p className="mt-1 text-sm text-slate-400">
              {pick(PLATFORM_LABELS[row.platform] ?? { ar: row.platform, en: row.platform })}
              {row.contact ? ` · ${row.contact}` : ""} · {tr(`خصم ${Number(row.discount_percent)}%`, `${Number(row.discount_percent)}% discount`)} · {tr(`عمولة ${Number(row.commission_percent)}%`, `${Number(row.commission_percent)}% commission`)} · {tr(`إحالة ${row.attribution_days} يوم`, `${row.attribution_days}-day attribution`)}
            </p>
            {row.social_url ? <a href={row.social_url} target="_blank" rel="noreferrer noopener" dir="ltr" className="mt-1 inline-block max-w-full truncate text-xs text-[#8fe0ff] hover:underline">{row.social_url}</a> : null}
          </div>
          <div className="flex flex-wrap gap-2">
            <StatusChip tone={row.status === "active" ? "good" : "bad"}>{row.status === "active" ? tr("نشط", "Active") : tr("موقوف", "Suspended")}</StatusChip>
            <StatusChip tone={linkOff ? "bad" : "good"}>{linkOff ? tr("الرابط معطّل", "Link off") : tr("الرابط يعمل", "Link on")}</StatusChip>
            <StatusChip tone={codeOff ? "bad" : "good"}>{codeOff ? tr("الكود معطّل", "Code off") : tr("الكود يعمل", "Code on")}</StatusChip>
          </div>
        </div>
        <div className="mt-4 grid gap-3 md:grid-cols-2">
          <CopyRow label={tr("كود الخصم", "Discount code")} value={row.discount_code} />
          <CopyRow label={tr("رابط الإحالة", "Referral link")} value={referralLink(origin, row.ref_code)} />
        </div>
        <p className="mt-3 text-sm text-slate-300"><KeyRound className="me-1 inline size-4 text-[#b3a6ff]" />{tr("لوحة المسوّق:", "Creator dashboard:")} {access}</p>
        {token ? <div className="mt-3"><OneTimeLink token={token} onClose={() => setToken(null)} /></div> : null}
        <div className="mt-4 flex flex-wrap gap-2">
          <button type="button" onClick={() => (editAction.clear(), setEditing(!editing))} className={small}><Pencil className="size-3.5" /> {tr("تعديل", "Edit")}</button>
          <button type="button" disabled={action.busy} onClick={() => void action.run(() => setCreatorStatus(row.id, row.status === "active" ? "suspended" : "active"), row.status === "active" ? { ar: "تم إيقاف المسوّق.", en: "Creator suspended." } : { ar: "تم تفعيل المسوّق.", en: "Creator activated." })} className={small}>
            {row.status === "active" ? <><Ban className="size-3.5" /> {tr("إيقاف", "Suspend")}</> : <><Play className="size-3.5" /> {tr("تفعيل", "Activate")}</>}
          </button>
          <button type="button" disabled={action.busy} onClick={() => void action.run(() => setCreatorLink(row.id, !row.link_revoked), row.link_revoked ? { ar: "تمت استعادة رابط الإحالة.", en: "Referral link restored." } : { ar: "تم إلغاء رابط الإحالة.", en: "Referral link revoked." })} className={small}>
            {row.link_revoked ? <><Link2 className="size-3.5" /> {tr("استعادة رابط الإحالة", "Restore referral link")}</> : <><Link2Off className="size-3.5" /> {tr("إلغاء رابط الإحالة", "Revoke referral link")}</>}
          </button>
          <button type="button" disabled={action.busy} onClick={() => setAsk({ kind: "regen" })} className={small}><RefreshCw className="size-3.5" /> {tr("إعادة توليد رابط اللوحة", "Regenerate dashboard link")}</button>
          <button type="button" disabled={action.busy || (!row.user_id && !detail?.access.pending)} onClick={() => setAsk({ kind: "revoke" })} className={small}><ShieldOff className="size-3.5" /> {tr("إلغاء الوصول", "Revoke access")}</button>
        </div>
        <div className="mt-3"><ActionStatus action={action} /></div>
        {editing ? (
          <div className="mt-4 border-t border-white/[0.06] pt-4">
            <CreatorForm
              mode="edit"
              action={editAction}
              initial={{ name: row.name, social_url: row.social_url ?? "", platform: row.platform, contact: row.contact ?? "", discount: Number(row.discount_percent), commission: Number(row.commission_percent), days: row.attribution_days, status: row.status, discount_code: row.discount_code, ref_code: row.ref_code }}
              onCancel={() => setEditing(false)}
              onSubmit={(value) => {
                void editAction.run(() => updateCreator(row.id, value), { ar: "تم حفظ التعديلات.", en: "Changes saved." });
              }}
            />
          </div>
        ) : null}
      </section>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        {(
          [
            [tr("الزيارات", "Visits"), num(row.visits)],
            [tr("التسجيلات", "Sign-ups"), num(row.registered)],
            [tr("الطلبات", "Requests"), num(row.requests)],
            [tr("العملاء المدفوعون", "Paying customers"), num(row.paid_customers)],
            [tr("المبيعات (ج.م)", "Sales (EGP)"), num(Number(row.sales))],
          ] as const
        ).map(([label, value]) => (
          <div key={label} className={glass}><div className="text-xs text-slate-400">{label}</div><div className="mt-1 text-2xl font-extrabold">{value}</div></div>
        ))}
      </div>

      {failed ? <Empty>{tr("تعذّر تحميل تفاصيل المسوّق.", "Could not load the creator's details.")}</Empty> : null}
      {!detail && !failed ? <Empty>{tr("جارٍ التحميل...", "Loading...")}</Empty> : null}
      {detail ? (
        <>
          <section className={glass}>
            <h3 className="text-lg font-bold">{tr("المدفوعات", "Payments")} <span className="text-sm font-normal text-slate-500">({detail.payments.length})</span></h3>
            {detail.payments.length ? (
              <div className="mt-3 overflow-x-auto">
                <table className="w-full min-w-[820px]">
                  <thead><tr><th className={th}>{tr("العميل / المشروع", "Customer / project")}</th><th className={th}>{tr("المبلغ", "Amount")}</th><th className={th}>{tr("الحالة", "Status")}</th><th className={th}>{tr("التاريخ / من أكّد", "Date / confirmed by")}</th><th className={th}>{tr("العمولة", "Commission")}</th><th className={th}>{tr("تكلفة الخدمة", "Service cost")}</th><th className={th} /></tr></thead>
                  <tbody>{detail.payments.map((p) => <PaymentRow key={p.payment_id} payment={p} action={action} onAskConfirm={(payment) => setAsk({ kind: "pay", payment })} />)}</tbody>
                </table>
              </div>
            ) : (
              <div className="mt-3"><Empty>{tr("لا توجد دفعات لعملاء هذا المسوّق بعد.", "No payments from this creator's customers yet.")}</Empty></div>
            )}
          </section>

          <section className={glass}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="text-lg font-bold">{tr("العملاء", "Customers")} <span className="text-sm font-normal text-slate-500">({customers.length})</span></h3>
              <select value={payFilter} onChange={(e) => setPayFilter(e.target.value)} aria-label={tr("فلتر حالة العملاء", "Filter customers by status")} className={`${input} w-auto`}>
                <option value="all">{tr("كل الحالات", "All statuses")}</option>
                {Object.entries(PAYMENT_STATE_LABELS).map(([key, text]) => <option key={key} value={key}>{pick(text)}</option>)}
              </select>
            </div>
            {customers.length ? (
              <div className="mt-3 overflow-x-auto">
                <table className="w-full min-w-[820px]">
                  <thead><tr><th className={th}>{tr("العميل", "Customer")}</th><th className={th}>{tr("سجّل في", "Registered")}</th><th className={th}>{tr("الطريقة", "Via")}</th><th className={th}>{tr("الطلبات", "Requests")}</th><th className={th}>{tr("حالة الطلب", "Request")}</th><th className={th}>{tr("حالة الدفع", "Payment")}</th><th className={th}>{tr("المدفوع", "Paid")}</th><th className={th}>{tr("أول / آخر مصدر", "First / last source")}</th></tr></thead>
                  <tbody>
                    {customers.map((c) => (
                      <tr key={c.client_id} className="border-t border-white/[0.06]">
                        <td className={td}>{c.name ?? "—"}<div className="text-xs text-slate-500">#{c.customer_number ?? ""}{c.new_account ? "" : ` · ${tr("حساب قديم", "existing account")}`}</div></td>
                        <td className={`${td} text-xs text-slate-400`}>{when(c.registered_at)}</td>
                        <td className={td}>{c.method === "code" ? tr("كود", "Code") : tr("رابط", "Link")}{c.discount_code ? <bdi className="ms-1 font-mono text-xs text-[#8fe0ff]">{c.discount_code}</bdi> : null}</td>
                        <td className={td}>{c.requests}</td>
                        <td className={td}>{pick(REQUEST_STATE_LABELS[c.request_status] ?? REQUEST_STATE_LABELS.none)}</td>
                        <td className={td}><StatusChip tone={c.payment_status === "confirmed" ? "good" : c.payment_status === "pending" ? "warn" : "muted"}>{pick(PAYMENT_STATE_LABELS[c.payment_status] ?? PAYMENT_STATE_LABELS.unpaid)}</StatusChip></td>
                        <td className={`${td} whitespace-nowrap`}>{num(Number(c.paid_total))}</td>
                        <td className={`${td} max-w-[220px] text-xs text-slate-400`}><div className="truncate">{c.first_creator ?? "—"} · {c.first_source ?? tr("مباشر", "direct")}</div><div className="truncate">{c.last_creator ?? "—"} · {c.last_source ?? tr("مباشر", "direct")}</div></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="mt-3"><Empty>{tr("لا يوجد عملاء بهذه الحالة.", "No customers with this status.")}</Empty></div>
            )}
          </section>

          <section className={glass}>
            <h3 className="text-lg font-bold">{tr("آخر الزيارات والمصادر", "Latest visits and sources")}</h3>
            {detail.sources.length ? (
              <ul className="mt-3 grid gap-2">
                {detail.sources.slice(0, 50).map((s, i) => (
                  <li key={`${s.at}-${i}`} className="grid grid-cols-[minmax(0,1fr)_auto] gap-3 rounded-xl bg-white/[0.03] px-3 py-2 text-sm">
                    <span className="min-w-0 truncate">{s.own ? "" : `${s.creator} · `}<bdi dir="ltr">{s.source ?? tr("مباشر", "direct")}</bdi> <bdi dir="ltr" className="text-xs text-slate-500">{s.path ?? ""}</bdi>{s.client_name ? ` · ${s.client_name}` : ""}</span>
                    <span className="shrink-0 text-xs text-slate-500">{when(s.at)}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="mt-3"><Empty>{tr("لا توجد زيارات بعد.", "No visits yet.")}</Empty></div>
            )}
          </section>
        </>
      ) : null}

      {ask?.kind === "pay" ? (
        <Confirm
          title={tr("تأكيد الدفع", "Confirm payment")}
          body={tr(
            `سيتم تسجيل دفعة ${num(Number(ask.payment.amount))} ${ask.payment.currency ?? ""} من ${ask.payment.client_name ?? "العميل"} كمدفوعة، وتُحسب عمولة المسوّق، ويُسجَّل ذلك في سجل التدقيق.`,
            `The ${num(Number(ask.payment.amount))} ${ask.payment.currency ?? ""} payment from ${ask.payment.client_name ?? "the customer"} will be marked as paid, the creator's commission calculated, and the confirmation written to the audit log.`,
          )}
          confirmLabel={tr("نعم، أكّد الدفع", "Yes, confirm payment")}
          busy={action.busy}
          onCancel={() => setAsk(null)}
          onConfirm={() => {
            const id = ask.payment.payment_id;
            setAsk(null);
            void action.run(() => confirmCreatorPayment(id), { ar: "تم تأكيد الدفع.", en: "Payment confirmed." });
          }}
        />
      ) : null}
      {ask?.kind === "regen" ? (
        <Confirm
          title={tr("إعادة توليد رابط اللوحة", "Regenerate dashboard link")}
          body={tr("الرابط القديم سيتوقف، والحساب المربوط حاليًا سيفقد الوصول للوحة حتى يستخدم الرابط الجديد.", "The old link stops working, and the currently linked account loses the dashboard until it uses the new link.")}
          confirmLabel={tr("توليد رابط جديد", "Generate new link")}
          busy={action.busy}
          onCancel={() => setAsk(null)}
          onConfirm={() => {
            setAsk(null);
            void action.run(() => newCreatorAccess(row.id), { ar: "تم توليد رابط جديد.", en: "New link generated." }).then((t) => t && setToken(t));
          }}
        />
      ) : null}
      {ask?.kind === "revoke" ? (
        <Confirm
          title={tr("إلغاء الوصول للوحة", "Revoke dashboard access")}
          body={tr("سيُفصل حساب المسوّق عن اللوحة ويُلغى أي رابط دعوة لم يُستخدم. البيانات لا تُحذف.", "The creator's account is unlinked from the dashboard and any unused invite link is cancelled. No data is deleted.")}
          confirmLabel={tr("إلغاء الوصول", "Revoke access")}
          busy={action.busy}
          onCancel={() => setAsk(null)}
          onConfirm={() => {
            setAsk(null);
            setToken(null);
            void action.run(() => revokeCreatorAccess(row.id), { ar: "تم إلغاء الوصول.", en: "Access revoked." });
          }}
        />
      ) : null}
    </div>
  );
}

// ---------- the section ----------
function periodRange(period: Period, from: string, to: string): { from: string | null; to: string | null } {
  if (period === "all") return { from: null, to: null };
  if (period === "custom") {
    const start = from ? new Date(`${from}T00:00:00`) : null;
    const end = to ? new Date(`${to}T00:00:00`) : null;
    if (end) end.setDate(end.getDate() + 1);
    return { from: start && !Number.isNaN(start.getTime()) ? start.toISOString() : null, to: end && !Number.isNaN(end.getTime()) ? end.toISOString() : null };
  }
  return { from: new Date(Date.now() - Number(period) * 86400000).toISOString(), to: null };
}

function Charts({ rows, series }: { rows: CreatorRow[]; series: SeriesPoint[] }) {
  const { tr } = usePrefs();
  const names = { visits: tr("زيارات", "Visits"), registered: tr("تسجيلات", "Sign-ups"), paid: tr("مدفوعون", "Paying") };
  const compare = rows.slice().sort((a, b) => b.visits - a.visits).slice(0, 12).map((r) => ({ name: r.name, visits: r.visits, registered: r.registered, paid: r.paid_customers }));
  const daily = series.map((p) => ({ ...p, day: p.day.slice(5) }));
  return (
    <div className="grid gap-5 xl:grid-cols-2">
      <section className={glass}>
        <h3 className="text-lg font-bold">{tr("مقارنة المسوّقين", "Creator comparison")}</h3>
        <div className="mt-3 h-72" dir="ltr">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={compare}>
              <CartesianGrid stroke="#ffffff10" vertical={false} />
              <XAxis dataKey="name" tick={{ fill: "#94a3b8", fontSize: 11 }} />
              <YAxis allowDecimals={false} tick={{ fill: "#94a3b8", fontSize: 11 }} />
              <Tooltip contentStyle={tooltipStyle} cursor={{ fill: "#ffffff08" }} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Bar dataKey="visits" name={names.visits} fill="#39d0ff" radius={[4, 4, 0, 0]} />
              <Bar dataKey="registered" name={names.registered} fill="#7b61ff" radius={[4, 4, 0, 0]} />
              <Bar dataKey="paid" name={names.paid} fill="#34d399" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>
      <section className={glass}>
        <h3 className="text-lg font-bold">{tr("الحركة اليومية", "Daily activity")}</h3>
        <div className="mt-3 h-72" dir="ltr">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={daily}>
              <CartesianGrid stroke="#ffffff10" vertical={false} />
              <XAxis dataKey="day" tick={{ fill: "#94a3b8", fontSize: 11 }} minTickGap={24} />
              <YAxis allowDecimals={false} tick={{ fill: "#94a3b8", fontSize: 11 }} />
              <Tooltip contentStyle={tooltipStyle} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Line type="monotone" dataKey="visits" name={names.visits} stroke="#39d0ff" strokeWidth={2} dot={false} />
              <Line type="monotone" dataKey="registered" name={names.registered} stroke="#7b61ff" strokeWidth={2} dot={false} />
              <Line type="monotone" dataKey="paid" name={names.paid} stroke="#34d399" strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </section>
    </div>
  );
}

export function AdminCreators({ clients }: { clients: { id: string; full_name: string }[] }) {
  const { tr, pick } = usePrefs();
  const when = useWhen();
  const [tab, setTab] = useState<Tab>("creators");
  const [period, setPeriod] = useState<Period>("all");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [data, setData] = useState<Loaded | null>(null);
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [failed, setFailed] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);
  const [created, setCreated] = useState<{ ref_code: string; discount_code: string; access_token: string } | null>(null);
  const [formKey, setFormKey] = useState(0);
  const [version, setVersion] = useState(0);
  const [settingsDraft, setSettingsDraft] = useState<CreatorSettings | null>(null);
  const range = useMemo(() => periodRange(period, from, to), [period, from, to]);
  const latest = useRef(0);

  const reload = useCallback(() => {
    const call = ++latest.current;
    Promise.all([loadCreatorsAdmin(range.from, range.to), loadAuditLogs()])
      .then(([loaded, audit]) => {
        if (call !== latest.current) return;
        setData(loaded);
        setLogs(audit);
        setFailed(false);
        setVersion((v) => v + 1);
      })
      .catch((cause: unknown) => {
        console.error("[creators] load failed:", cause instanceof Error ? cause.message : cause);
        if (call === latest.current) setFailed(true);
      });
  }, [range.from, range.to]);

  useEffect(() => {
    reload();
    // Live updates when the database sends them, and a 30-second refresh as the fallback.
    const timer = setInterval(reload, 30000);
    let stop: (() => void) | undefined;
    try {
      stop = subscribeToCreators(reload);
    } catch (cause) {
      console.error("[creators] live updates unavailable:", cause);
    }
    return () => {
      clearInterval(timer);
      stop?.();
    };
  }, [reload]);

  const action = useAction(reload);
  const createAction = useAction(reload);
  const nameOf = (id: string | null) => clients.find((c) => c.id === id)?.full_name ?? tr("النظام", "System");
  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (data?.rows ?? []).filter((r) => (statusFilter === "all" || r.status === statusFilter) && (!q || r.name.toLowerCase().includes(q) || r.discount_code.toLowerCase().includes(q) || r.ref_code.toLowerCase().includes(q)));
  }, [data, search, statusFilter]);
  const totals = useMemo(() => analytics(data?.rows ?? []), [data]);
  const current = selected ? data?.rows.find((r) => r.id === selected) : undefined;
  const settings = settingsDraft ?? data?.settings ?? { suspend_disables_link: true, suspend_disables_code: true };
  const egp = tr("ج.م", "EGP");

  if (failed && !data) {
    return (
      <div className="mx-auto max-w-[1500px]">
        <Empty>{tr("تعذّر تحميل بيانات المسوّقين.", "Could not load the creators data.")}</Empty>
        <button type="button" onClick={reload} className={`${outline} mt-3`}>{tr("إعادة المحاولة", "Retry")}</button>
      </div>
    );
  }
  if (!data) return <div className="mx-auto max-w-[1500px]"><Empty>{tr("جارٍ التحميل...", "Loading...")}</Empty></div>;

  if (current) {
    return (
      <div className="mx-auto max-w-[1500px]">
        <CreatorView row={current} settings={data.settings} onBack={() => setSelected(null)} reload={reload} version={version} />
      </div>
    );
  }

  const cards: [string, string][] = [
    [tr("عدد المسوّقين", "Creators"), num(totals.creators)],
    [tr("إجمالي الزيارات", "Total visits"), num(totals.visits)],
    [tr("العملاء المدفوعون", "Paying customers"), num(totals.paidCustomers)],
    [`${tr("إجمالي المبيعات", "Total sales")} (${egp})`, num(totals.sales)],
  ];

  return (
    <div className="mx-auto grid max-w-[1500px] gap-5">
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {cards.map(([label, value], i) => (
          <div key={label} className={`${glass} relative overflow-hidden`}>
            <div className={`absolute -end-6 -top-6 size-20 rounded-full blur-2xl ${i % 2 ? "bg-[#7b61ff]/30" : "bg-[#39d0ff]/30"}`} aria-hidden />
            <div className="relative text-xs text-slate-400">{label}</div>
            <div className="relative mt-1 text-2xl font-extrabold sm:text-3xl">{value}</div>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-end justify-between gap-3">
        <Tabs<Tab>
          tabs={[
            ["creators", { ar: "المسوّقون", en: "Creators" }],
            ["analytics", { ar: "التحليلات", en: "Analytics" }],
            ["new", { ar: "إضافة مسوّق جديد", en: "Add a new creator" }],
            ["audit", { ar: "سجل التدقيق", en: "Audit log" }],
            ["settings", { ar: "الإعدادات", en: "Settings" }],
          ]}
          active={tab}
          onChange={setTab}
        />
        <div className="flex flex-wrap items-end gap-2">
          <label className="grid gap-1 text-xs text-slate-400">
            {tr("الفترة", "Period")}
            <select value={period} onChange={(e) => setPeriod(e.target.value as Period)} className={`${input} w-auto`}>
              <option value="all">{tr("كل الفترات", "All time")}</option>
              <option value="7">{tr("آخر 7 أيام", "Last 7 days")}</option>
              <option value="30">{tr("آخر 30 يومًا", "Last 30 days")}</option>
              <option value="90">{tr("آخر 90 يومًا", "Last 90 days")}</option>
              <option value="custom">{tr("فترة محددة", "Custom range")}</option>
            </select>
          </label>
          {period === "custom" ? (
            <>
              <label className="grid gap-1 text-xs text-slate-400">{tr("من", "From")}<input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className={`${input} w-auto`} /></label>
              <label className="grid gap-1 text-xs text-slate-400">{tr("إلى", "To")}<input type="date" value={to} onChange={(e) => setTo(e.target.value)} className={`${input} w-auto`} /></label>
            </>
          ) : null}
        </div>
      </div>

      {tab === "creators" ? (
        <section className={glass}>
          <div className="flex flex-wrap items-center gap-3">
            <label className="flex h-11 min-w-0 flex-1 items-center gap-2 rounded-xl border border-white/10 bg-[#0d1120] px-3">
              <Search className="size-4 shrink-0 text-slate-400" />
              <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder={tr("بحث بالاسم أو الكود...", "Search by name or code...")} aria-label={tr("بحث في المسوّقين", "Search creators")} className="h-full min-w-0 flex-1 bg-transparent text-sm outline-hidden placeholder:text-slate-500" />
            </label>
            <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} aria-label={tr("حالة المسوّق", "Creator status")} className={`${input} w-auto`}>
              <option value="all">{tr("كل الحالات", "All statuses")}</option>
              <option value="active">{tr("نشط", "Active")}</option>
              <option value="suspended">{tr("موقوف", "Suspended")}</option>
            </select>
            <button type="button" disabled={!rows.length} onClick={() => download("creators-report.csv", creatorsCsv(rows, window.location.origin))} className={outline}>
              <Download className="size-4" /> {tr("تصدير التقرير", "Export report")}
            </button>
            <button type="button" onClick={() => setTab("new")} className={primary}><UserPlus className="size-4" /> {tr("إضافة مسوّق", "Add creator")}</button>
          </div>
          <div className="mt-3"><ActionStatus action={action} /></div>
          {rows.length ? (
            <div className="mt-3 overflow-x-auto">
              <table className="w-full min-w-[1080px]">
                <thead>
                  <tr>
                    <th className={th}>{tr("الاسم", "Name")}</th><th className={th}>{tr("المنصة", "Platform")}</th><th className={th}>{tr("الكود", "Code")}</th><th className={th}>{tr("رابط الإحالة", "Referral link")}</th>
                    <th className={th}>{tr("الزيارات", "Visits")}</th><th className={th}>{tr("التسجيلات", "Sign-ups")}</th><th className={th}>{tr("الطلبات", "Requests")}</th><th className={th}>{tr("المدفوعون", "Paying")}</th>
                    <th className={th}>{tr("الحالة", "Status")}</th><th className={th}>{tr("رابط اللوحة", "Dashboard")}</th><th className={th} />
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => {
                    const linkOff = r.link_revoked || (r.status === "suspended" && data.settings.suspend_disables_link);
                    return (
                      <tr key={r.id} className="border-t border-white/[0.06]">
                        <td className={`${td} max-w-[180px] truncate font-bold`}>{r.name}</td>
                        <td className={td}>{pick(PLATFORM_LABELS[r.platform] ?? { ar: r.platform, en: r.platform })}</td>
                        <td className={td}><bdi className="font-mono text-xs text-[#8fe0ff]">{r.discount_code}</bdi> <span className="text-xs text-slate-500">{Number(r.discount_percent)}%</span></td>
                        <td className={td}>
                          <div className="flex items-center gap-2">
                            <bdi dir="ltr" className={`font-mono text-xs ${linkOff ? "text-slate-500 line-through" : "text-slate-200"}`}>?ref={r.ref_code}</bdi>
                            <CopyButton value={referralLink(window.location.origin, r.ref_code)} label={tr(`نسخ رابط ${r.name}`, `Copy ${r.name}'s link`)} />
                          </div>
                        </td>
                        <td className={td}>{num(r.visits)}</td><td className={td}>{num(r.registered)}</td><td className={td}>{num(r.requests)}</td><td className={td}>{num(r.paid_customers)}</td>
                        <td className={td}><StatusChip tone={r.status === "active" ? "good" : "bad"}>{r.status === "active" ? tr("نشط", "Active") : tr("موقوف", "Suspended")}</StatusChip></td>
                        <td className={td}><StatusChip tone={r.user_id ? "good" : "muted"}>{r.user_id ? tr("مربوط بحساب", "Linked") : tr("غير مربوط", "Not linked")}</StatusChip></td>
                        <td className={td}>
                          <div className="flex gap-1.5">
                            <button type="button" onClick={() => setSelected(r.id)} className={small}><Eye className="size-3.5" /> {tr("التفاصيل", "Details")}</button>
                            <button
                              type="button"
                              disabled={action.busy}
                              aria-label={r.status === "active" ? tr(`إيقاف ${r.name}`, `Suspend ${r.name}`) : tr(`تفعيل ${r.name}`, `Activate ${r.name}`)}
                              onClick={() => void action.run(() => setCreatorStatus(r.id, r.status === "active" ? "suspended" : "active"), r.status === "active" ? { ar: "تم إيقاف المسوّق.", en: "Creator suspended." } : { ar: "تم تفعيل المسوّق.", en: "Creator activated." })}
                              className={small}
                            >
                              {r.status === "active" ? <Ban className="size-3.5" /> : <Play className="size-3.5" />}
                              {r.status === "active" ? tr("إيقاف", "Suspend") : tr("تفعيل", "Activate")}
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="mt-3"><Empty>{data.rows.length ? tr("لا توجد نتائج مطابقة.", "No matching creators.") : tr("لا يوجد مسوّقون بعد. أضف أول مسوّق.", "No creators yet. Add the first one.")}</Empty></div>
          )}
        </section>
      ) : null}

      {tab === "analytics" ? (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {(
              [
                [`${tr("المبيعات الفعلية", "Actual sales")} (${egp})`, num(totals.sales)],
                [tr("الخصومات المستخدمة (طلب)", "Discount codes used (requests)"), num(totals.discountsUsed)],
                [`${tr("العمولات المستحقة", "Commissions due")} (${egp})`, num(totals.commission)],
                [`${tr("صافي الإيرادات", "Net revenue")} (${egp})`, num(totals.net)],
                [`${tr("تكلفة الخدمات", "Service cost")} (${egp})`, num(totals.cost)],
                [tr("معدل التحويل (زيارة → عميل مدفوع)", "Conversion (visit → paying customer)"), `${totals.conversion}%`],
                [tr("التسجيلات", "Sign-ups"), num(totals.registered)],
                [tr("طلبات العملاء", "Customer requests"), num(totals.requests)],
              ] as const
            ).map(([label, value]) => (
              <div key={label} className={glass}><div className="text-xs text-slate-400">{label}</div><div className="mt-1 text-xl font-extrabold sm:text-2xl">{value}</div></div>
            ))}
          </div>
          <Charts rows={data.rows} series={data.series} />
        </>
      ) : null}

      {tab === "new" ? (
        <section className={glass}>
          <h2 className="mb-4 text-lg font-bold">{tr("إضافة مسوّق جديد", "Add a new creator")}</h2>
          {created ? (
            <div className="mb-5 grid gap-3" data-testid="creator-created">
              <p role="status" className="rounded-xl border border-emerald-400/20 bg-emerald-400/5 p-3 text-sm text-emerald-200">{tr("تم إنشاء المسوّق.", "Creator created.")}</p>
              <div className="grid gap-3 md:grid-cols-2">
                <CopyRow label={tr("كود الخصم", "Discount code")} value={created.discount_code} />
                <CopyRow label={tr("رابط الإحالة", "Referral link")} value={referralLink(window.location.origin, created.ref_code)} />
              </div>
              <OneTimeLink token={created.access_token} onClose={() => setCreated(null)} />
            </div>
          ) : null}
          <CreatorForm
            key={formKey}
            mode="create"
            initial={EMPTY}
            action={createAction}
            onSubmit={(value) => {
              void createAction.run(() => createCreator(value)).then((result) => {
                if (!result) return;
                setCreated(result);
                setFormKey((k) => k + 1);
              });
            }}
          />
        </section>
      ) : null}

      {tab === "audit" ? (
        <section className={glass}>
          <h2 className="mb-4 text-lg font-bold">{tr("سجل التدقيق", "Audit log")}</h2>
          {logs.length ? (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px]">
                <thead>
                  <tr>
                    <th className={th}>{tr("الوقت", "Time")}</th>
                    <th className={th}>{tr("الإجراء", "Action")}</th>
                    <th className={th}>{tr("المسوّق", "Creator")}</th>
                    <th className={th}>{tr("بواسطة", "By")}</th>
                  </tr>
                </thead>
                <tbody>
                  {logs.map((log) => (
                    <tr key={log.id} className="border-t border-white/[0.06]">
                      <td className={`${td} whitespace-nowrap text-slate-300`}>{when(log.created_at)}</td>
                      <td className={td}>{pick(AUDIT_LABELS[log.action] ?? { ar: log.action, en: log.action })}</td>
                      <td className={td}>{data.rows.find((r) => r.id === log.creator_id)?.name ?? "—"}</td>
                      <td className={td}>{nameOf(log.actor_id)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <Empty>{tr("لا توجد عمليات مسجّلة بعد.", "No recorded actions yet.")}</Empty>
          )}
        </section>
      ) : null}

      {tab === "settings" ? (
        <section className={`${glass} grid max-w-2xl gap-4`}>
          <h2 className="text-lg font-bold">{tr("إعدادات المسوّقين", "Creator settings")}</h2>
          <label className="flex items-start gap-3 text-sm">
            <input
              type="checkbox"
              className="mt-1 size-4"
              checked={settings.suspend_disables_link}
              onChange={(e) => setSettingsDraft({ ...settings, suspend_disables_link: e.target.checked })}
            />
            <span>{tr("إيقاف المسوّق يعطّل رابط الإحالة الخاص به", "Suspending a creator disables their referral link")}</span>
          </label>
          <label className="flex items-start gap-3 text-sm">
            <input
              type="checkbox"
              className="mt-1 size-4"
              checked={settings.suspend_disables_code}
              onChange={(e) => setSettingsDraft({ ...settings, suspend_disables_code: e.target.checked })}
            />
            <span>{tr("إيقاف المسوّق يعطّل كود الخصم الخاص به", "Suspending a creator disables their discount code")}</span>
          </label>
          <ActionStatus action={action} />
          <div className="flex gap-2">
            <button
              type="button"
              disabled={action.busy || !settingsDraft}
              onClick={() => {
                if (!settingsDraft) return;
                void action.run(async () => { await saveCreatorSettings(settingsDraft); return true; }, { ar: "تم حفظ الإعدادات.", en: "Settings saved." }).then((ok) => {
                  if (ok !== undefined) setSettingsDraft(null);
                });
              }}
              className={primary}
            >
              {tr("حفظ الإعدادات", "Save settings")}
            </button>
            {settingsDraft ? (
              <button type="button" onClick={() => setSettingsDraft(null)} className={outline}>{tr("إلغاء", "Cancel")}</button>
            ) : null}
          </div>
        </section>
      ) : null}
    </div>
  );
}
