import { Pencil, Plus, Trash2 } from "lucide-react";
import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import type { ClientProfile } from "@/lib/portal-data";
import { usePrefs, type L } from "@/lib/preferences";
import { sourceLabel } from "@/lib/points";
import {
  decideReferral,
  deleteCampaign,
  loadAdminReferrals,
  referralReason,
  referralStatus,
  saveCampaign,
  saveReferralSettings,
  setCodeActive,
  type AdminReferrals as Data,
  type Referral,
  type ReferralCampaign,
} from "@/lib/referrals";
import { area, input, outline, primary } from "./portal-sections";
import { ActionStatus, chip, Empty, glass, num, Tabs, usePointsAction, useWhen } from "./points-shared";

type Tab = "referrals" | "settings" | "campaigns" | "codes" | "log";
type Action = ReturnType<typeof usePointsAction>;
type Shared = { data: Data; action: Action; nameOf: (id: string) => string };
const l = (ar: string, en: string): L => ({ ar, en });
const tone: Record<string, string> = {
  approved: "bg-emerald-400/10 text-emerald-200",
  pending: "bg-amber-400/10 text-amber-200",
  awaiting: "bg-sky-400/10 text-sky-200",
  rejected: "bg-red-400/10 text-red-200",
};
const whole = (text: string) => (text.trim() === "" || !(Number(text) > 0) ? null : Math.floor(Number(text)));
const toLocal = (iso: string | null) => {
  if (!iso) return "";
  const d = new Date(iso);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
};
const toIso = (local: string) => (local && !Number.isNaN(Date.parse(local)) ? new Date(local).toISOString() : null);

export function AdminReferrals({ clients }: { clients: ClientProfile[] }) {
  const { tr } = usePrefs();
  const [data, setData] = useState<Data | null>(null);
  const [failed, setFailed] = useState(false);
  const [tab, setTab] = useState<Tab>("referrals");
  const reload = useCallback(() => {
    loadAdminReferrals()
      .then((next) => {
        setData(next);
        setFailed(false);
      })
      .catch((cause: unknown) => {
        console.error("[admin referrals] failed to load", cause);
        setFailed(true);
      });
  }, []);
  useEffect(reload, [reload]);
  const action = usePointsAction(reload);
  const names = useMemo(() => new Map(clients.map((c) => [c.id, c.full_name])), [clients]);
  const nameOf = useCallback((id: string) => names.get(id) ?? id.slice(0, 8), [names]);

  if (failed && !data)
    return (
      <section className={`${glass} mx-auto max-w-[1500px]`}>
        <p className="text-sm text-red-200">{tr("تعذّر تحميل بيانات الإحالات.", "Could not load the referral data.")}</p>
        <button onClick={reload} className={`${outline} mt-4`}>{tr("إعادة المحاولة", "Retry")}</button>
      </section>
    );
  if (!data) return <p className="p-8 text-center text-sm text-slate-400">{tr("جارٍ التحميل...", "Loading...")}</p>;

  const count = (status: string) => data.referrals.filter((r) => r.status === status).length;
  const waiting = count("pending");
  const stats = [
    [tr("زيارات الروابط", "Link visits"), data.visits],
    [tr("إحالات ناجحة", "Successful referrals"), count("approved")],
    [tr("بانتظار المراجعة", "Awaiting review"), waiting],
    [tr("بانتظار تأكيد الحساب", "Awaiting confirmation"), count("awaiting")],
    [tr("نقاط ممنوحة", "Points granted"), data.rewards.reduce((sum, r) => sum + r.points, 0)],
  ] as const;
  const tabs = [
    ["referrals", l("الإحالات", "Referrals"), waiting],
    ["settings", l("الإعدادات والشروط", "Settings & conditions")],
    ["campaigns", l("الحملات", "Campaigns")],
    ["codes", l("أكواد العملاء", "Customer codes")],
    ["log", l("سجل المكافآت", "Rewards log")],
  ] as const;
  const shared = { data, action, nameOf };

  return (
    <div className="mx-auto grid max-w-[1500px] gap-5">
      <section className={glass}>
        <h2 className="text-xl font-bold">{tr("إدارة الإحالات", "Referral Management")}</h2>
        <p className="mt-1 text-sm text-slate-400">{tr("النقاط تُضاف فقط بعد إنشاء حساب جديد بنجاح عبر رابط دعوة، وليس عند زيارة الرابط.", "Points are added only after a new account is successfully created through an invite link, never for a visit.")}</p>
        <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-5">
          {stats.map(([label, value]) => (
            <div key={label} className="rounded-xl border border-white/[0.06] bg-[#0b1020] p-3">
              <p className="text-xl font-extrabold" dir="ltr">{num(value)}</p>
              <p className="mt-1 text-xs text-slate-400">{label}</p>
            </div>
          ))}
        </div>
      </section>
      <Tabs tabs={tabs} active={tab} onChange={setTab} />
      <ActionStatus action={action} />
      {tab === "referrals" ? <ReferralsTab {...shared} /> : null}
      {tab === "settings" ? <SettingsTab {...shared} /> : null}
      {tab === "campaigns" ? <CampaignsTab {...shared} /> : null}
      {tab === "codes" ? <CodesTab {...shared} /> : null}
      {tab === "log" ? <LogTab {...shared} /> : null}
    </div>
  );
}

function ReferralsTab({ data, action, nameOf }: Shared) {
  const { tr, pick } = usePrefs();
  const when = useWhen();
  const [filter, setFilter] = useState("all");
  const rows = data.referrals.filter((r) => filter === "all" || r.status === filter);
  return (
    <section className={glass}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-bold">{tr("كل الإحالات", "All referrals")} <span className="text-sm font-normal text-slate-500">({rows.length})</span></h2>
        <select value={filter} onChange={(e) => setFilter(e.target.value)} aria-label={tr("تصفية حسب الحالة", "Filter by status")} className={`${input} w-auto`}>
          <option value="all">{tr("كل الحالات", "All statuses")}</option>
          {["pending", "awaiting", "approved", "rejected"].map((s) => (
            <option key={s} value={s}>{pick(referralStatus(s))}</option>
          ))}
        </select>
      </div>
      <div className="mt-4 space-y-3">
        {rows.length === 0 ? <Empty>{tr("لا توجد إحالات.", "No referrals.")}</Empty> : null}
        {rows.map((r) => {
          const reason = referralReason(r.reason);
          return (
            <div key={r.id} className="rounded-xl border border-white/[0.06] bg-[#0b1020] p-4">
              <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
                <div className="min-w-0 text-sm">
                  <p className="font-bold" dir="auto">#{r.referral_number} · {tr("صاحب الرابط:", "Inviter:")} {nameOf(r.owner_id)}</p>
                  <p className="mt-1 text-slate-300" dir="auto">{tr("سجّل من خلاله:", "Signed up through it:")} {nameOf(r.invited_id)}</p>
                  <p className="mt-1 text-xs text-slate-400">
                    {tr("الزيارة:", "Visit:")} {r.visited_at ? when(r.visited_at) : "—"} · {tr("التسجيل:", "Sign-up:")} {when(r.registered_at)}
                    {r.source ? ` · ${r.source}` : ""} · <span dir="ltr">{r.code}</span>
                  </p>
                  {reason ? <p className="mt-1 text-xs text-amber-200">{tr("السبب:", "Reason:")} {pick(reason)}</p> : null}
                  {r.purchase_at ? <p className="mt-1 text-xs text-slate-400">{tr("مكافأة أول شراء:", "First purchase bonus:")} <span dir="ltr">+{num(r.purchase_points)}</span></p> : null}
                </div>
                <div className="grid shrink-0 justify-items-end gap-2">
                  <span className={`${chip} ${tone[r.status] ?? ""}`}>{pick(referralStatus(r.status))}</span>
                  {r.status === "approved" ? <span className="text-sm font-bold text-[#7df1ff]" dir="ltr">+{num(r.points)}</span> : null}
                </div>
              </div>
              {r.status === "pending" || r.status === "awaiting" ? <Decide referral={r} action={action} /> : null}
            </div>
          );
        })}
      </div>
    </section>
  );
}

function Decide({ referral, action }: { referral: Referral; action: Action }) {
  const { tr } = usePrefs();
  const [reason, setReason] = useState("");
  const decide = (approve: boolean) =>
    void action.run(() => decideReferral(referral.id, approve, reason).then(() => undefined), approve ? l("تم اعتماد الإحالة وإضافة النقاط.", "Referral approved and points added.") : l("تم رفض الإحالة.", "Referral rejected."));
  return (
    <div className="mt-3 grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto_auto]">
      <input value={reason} onChange={(e) => setReason(e.target.value)} maxLength={500} placeholder={tr("سبب الرفض (مطلوب عند الرفض)", "Reason (required to reject)")} aria-label={tr("سبب الرفض", "Reason for rejecting")} className={input} />
      <button disabled={action.busy} onClick={() => decide(true)} className={primary}>{tr("اعتماد", "Approve")}</button>
      <button disabled={action.busy || !reason.trim()} onClick={() => decide(false)} className={`${outline} text-red-200 disabled:opacity-50`}>{tr("رفض", "Reject")}</button>
    </div>
  );
}

function SettingsTab({ data, action }: Shared) {
  const { tr } = usePrefs();
  const s = data.settings;
  const [form, setForm] = useState({
    is_enabled: s?.is_enabled ?? true,
    inviter_points: String(s?.inviter_points ?? 0),
    welcome_enabled: s?.welcome_enabled ?? false,
    welcome_points: String(s?.welcome_points ?? 0),
    first_purchase_points: String(s?.first_purchase_points ?? 0),
    max_per_user: s?.max_per_user ? String(s.max_per_user) : "",
    link_valid_days: s?.link_valid_days ? String(s.link_valid_days) : "",
    require_confirmed: s?.require_confirmed ?? true,
    manual_review: s?.manual_review ?? false,
    terms_ar: s?.terms_ar ?? "",
    terms_en: s?.terms_en ?? "",
  });
  type Key = keyof typeof form;
  const text = (key: Key) => ({ value: String(form[key]), onChange: (e: { target: { value: string } }) => setForm((f) => ({ ...f, [key]: e.target.value })) });
  const flag = (key: Key, label: string) => (
    <label className="flex items-start gap-3 text-sm sm:col-span-2">
      <input type="checkbox" checked={form[key] === true} onChange={(e) => setForm((f) => ({ ...f, [key]: e.target.checked }))} className="mt-0.5 size-4" />
      {label}
    </label>
  );
  const submit = (event: FormEvent) => {
    event.preventDefault();
    void action.run(
      () =>
        saveReferralSettings({
          is_enabled: form.is_enabled,
          inviter_points: whole(form.inviter_points) ?? 0,
          welcome_enabled: form.welcome_enabled,
          welcome_points: whole(form.welcome_points) ?? 0,
          first_purchase_points: whole(form.first_purchase_points) ?? 0,
          max_per_user: whole(form.max_per_user),
          link_valid_days: whole(form.link_valid_days),
          require_confirmed: form.require_confirmed,
          manual_review: form.manual_review,
          terms_ar: form.terms_ar.trim() || null,
          terms_en: form.terms_en.trim() || null,
        }),
      l("تم حفظ إعدادات الإحالة.", "Referral settings saved."),
    );
  };
  return (
    <form onSubmit={submit} className={`${glass} grid gap-4 sm:grid-cols-2`}>
      <h2 className="text-lg font-bold sm:col-span-2">{tr("إعدادات المكافآت", "Reward settings")}</h2>
      {flag("is_enabled", tr("نظام الإحالات مفعّل (إيقافه يوقف احتساب أي إحالة جديدة)", "The referral system is on (switching it off stops counting any new referral)"))}
      <label className="grid gap-2 text-sm">{tr("نقاط الإحالة الواحدة لصاحب الرابط", "Points per referral for the inviter")}<input type="number" min="0" step="1" required {...text("inviter_points")} className={input} /></label>
      <label className="grid gap-2 text-sm">{tr("مكافأة إضافية عند أول شراء ناجح للعميل المدعو (0 = بدون)", "Extra bonus on the invited customer's first successful purchase (0 = none)")}<input type="number" min="0" step="1" {...text("first_purchase_points")} className={input} /></label>
      {flag("welcome_enabled", tr("العميل الجديد يحصل على نقاط ترحيبية أيضًا", "The new customer also gets welcome points"))}
      <label className="grid gap-2 text-sm">{tr("النقاط الترحيبية للعميل الجديد", "Welcome points for the new customer")}<input type="number" min="0" step="1" disabled={!form.welcome_enabled} {...text("welcome_points")} className={`${input} disabled:opacity-50`} /></label>
      <label className="grid gap-2 text-sm">{tr("الحد الأقصى لعدد الإحالات لكل عميل (فارغ = بلا حد)", "Maximum referrals per customer (empty = no limit)")}<input type="number" min="1" step="1" {...text("max_per_user")} className={input} /></label>
      <label className="grid gap-2 text-sm">{tr("صلاحية رابط الإحالة بالأيام (فارغ = دائم)", "Invite link validity in days (empty = never expires)")}<input type="number" min="1" step="1" {...text("link_valid_days")} className={input} /></label>
      <p className="text-xs text-slate-500 sm:col-span-2">{tr("لمكافأة مختلفة خلال فترة معينة استخدم «الحملات»، ولمكافأة مختلفة حسب الباقة حدّدها من «إدارة باقات المواقع».", "For a different reward during a period use Campaigns; for a different reward per package set it in Website Packages Management.")}</p>

      <h2 className="mt-2 text-lg font-bold sm:col-span-2">{tr("شروط احتساب الإحالة", "Conditions for counting a referral")}</h2>
      <ul className="list-disc space-y-1 ps-5 text-sm text-slate-400 sm:col-span-2">
        <li>{tr("لا نقاط عند زيارة الرابط أو عند بدء التسجيل فقط.", "No points for visiting the link or only starting to sign up.")}</li>
        <li>{tr("لا نقاط إلا بعد إنشاء حساب جديد بنجاح. الحسابات القديمة لا تُحتسب.", "Points only after a new account is successfully created. Existing accounts are never counted.")}</li>
        <li>{tr("لا يمكن للعميل إحالة نفسه، ولا تُحتسب الإحالة نفسها أكثر من مرة.", "A customer cannot refer themselves, and a referral is never counted twice.")}</li>
      </ul>
      {flag("require_confirmed", tr("اشتراط تأكيد البريد الإلكتروني أو رقم الهاتف قبل احتساب الإحالة", "Require email or phone confirmation before a referral counts"))}
      {flag("manual_review", tr("وضع الإحالات الجديدة في حالة «قيد المراجعة» حتى أعتمدها بنفسي", "Hold new referrals as “under review” until I approve them myself"))}
      <label className="grid gap-2 text-sm sm:col-span-2">{tr("شروط إضافية تظهر للعميل (بالعربية)", "Extra terms shown to customers (Arabic)")}<textarea rows={3} {...text("terms_ar")} className={area} /></label>
      <label className="grid gap-2 text-sm sm:col-span-2">{tr("شروط إضافية تظهر للعميل (بالإنجليزية)", "Extra terms shown to customers (English)")}<textarea rows={3} {...text("terms_en")} className={area} /></label>
      <button disabled={action.busy} className={`${primary} justify-self-start`}>{tr("حفظ الإعدادات", "Save settings")}</button>
    </form>
  );
}

function CampaignsTab({ data, action }: Shared) {
  const { tr } = usePrefs();
  const when = useWhen();
  const blank = { name: "", inviter_points: "", starts_at: "", ends_at: "", is_active: true };
  const [editing, setEditing] = useState<ReferralCampaign | "new" | null>(null);
  const [form, setForm] = useState(blank);
  const start = (c: ReferralCampaign | "new") => {
    action.clear();
    setEditing(c);
    setForm(c === "new" ? blank : { name: c.name, inviter_points: String(c.inviter_points), starts_at: toLocal(c.starts_at), ends_at: toLocal(c.ends_at), is_active: c.is_active });
  };
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!editing) return;
    const ok = await action.run(
      () => saveCampaign(editing === "new" ? null : editing.id, { name: form.name.trim(), inviter_points: whole(form.inviter_points) ?? 0, starts_at: toIso(form.starts_at), ends_at: toIso(form.ends_at), is_active: form.is_active }),
      l("تم حفظ الحملة.", "Campaign saved."),
    );
    if (ok) setEditing(null);
  };
  return (
    <section className={glass}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold">{tr("حملات الإحالة", "Referral campaigns")}</h2>
          <p className="mt-1 text-sm text-slate-400">{tr("خلال فترة الحملة المفعّلة تُستخدم نقاط الحملة بدل القيمة العامة لكل تسجيل جديد.", "During an active campaign its points replace the general value for each new sign-up.")}</p>
        </div>
        <button onClick={() => start("new")} className={primary}><Plus className="size-4" /> {tr("حملة جديدة", "New campaign")}</button>
      </div>
      {editing ? (
        <form onSubmit={(e) => void submit(e)} className="mt-4 grid gap-3 rounded-xl border border-white/[0.06] bg-[#0b1020] p-4 sm:grid-cols-2">
          <label className="grid gap-2 text-sm">{tr("اسم الحملة", "Campaign name")}<input required maxLength={120} value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} className={input} /></label>
          <label className="grid gap-2 text-sm">{tr("نقاط الإحالة خلال الحملة", "Points per referral during the campaign")}<input type="number" min="0" step="1" required value={form.inviter_points} onChange={(e) => setForm((f) => ({ ...f, inviter_points: e.target.value }))} className={input} /></label>
          <label className="grid gap-2 text-sm">{tr("تبدأ في (اختياري)", "Starts (optional)")}<input type="datetime-local" value={form.starts_at} onChange={(e) => setForm((f) => ({ ...f, starts_at: e.target.value }))} className={input} /></label>
          <label className="grid gap-2 text-sm">{tr("تنتهي في (اختياري)", "Ends (optional)")}<input type="datetime-local" value={form.ends_at} onChange={(e) => setForm((f) => ({ ...f, ends_at: e.target.value }))} className={input} /></label>
          <label className="flex items-center gap-3 text-sm sm:col-span-2"><input type="checkbox" checked={form.is_active} onChange={(e) => setForm((f) => ({ ...f, is_active: e.target.checked }))} className="size-4" />{tr("الحملة مفعّلة", "Campaign is on")}</label>
          <div className="flex gap-2 sm:col-span-2">
            <button disabled={action.busy} className={primary}>{tr("حفظ", "Save")}</button>
            <button type="button" onClick={() => setEditing(null)} className={outline}>{tr("إلغاء", "Cancel")}</button>
          </div>
        </form>
      ) : null}
      <div className="mt-4 space-y-2">
        {data.campaigns.length === 0 ? <Empty>{tr("لا توجد حملات.", "No campaigns.")}</Empty> : null}
        {data.campaigns.map((c) => (
          <div key={c.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-xl border border-white/[0.06] bg-[#0b1020] p-3">
            <div className="min-w-0">
              <p className="truncate text-sm font-bold" dir="auto">{c.name} · <span dir="ltr">+{num(c.inviter_points)}</span></p>
              <p className="mt-1 text-xs text-slate-400">
                {c.is_active ? tr("مفعّلة", "On") : tr("متوقفة", "Off")}
                {c.starts_at ? ` · ${tr("من", "from")} ${when(c.starts_at)}` : ""}
                {c.ends_at ? ` · ${tr("إلى", "to")} ${when(c.ends_at)}` : ""}
              </p>
            </div>
            <div className="flex shrink-0 gap-2">
              <button onClick={() => start(c)} aria-label={tr("تعديل", "Edit")} className="grid size-9 place-items-center rounded-lg border border-white/10"><Pencil className="size-3.5" /></button>
              <button disabled={action.busy} aria-label={tr("حذف", "Delete")} onClick={() => { if (window.confirm(tr("حذف هذه الحملة؟", "Delete this campaign?"))) void action.run(() => deleteCampaign(c.id), l("تم الحذف.", "Deleted.")); }} className="grid size-9 place-items-center rounded-lg border border-red-400/30 text-red-200"><Trash2 className="size-3.5" /></button>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

function CodesTab({ data, action, nameOf }: Shared) {
  const { tr } = usePrefs();
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();
  const rows = data.codes.filter((c) => !q || c.code.toLowerCase().includes(q) || nameOf(c.user_id).toLowerCase().includes(q));
  const total = (userId: string) => data.referrals.filter((r) => r.owner_id === userId && r.status === "approved").length;
  return (
    <section className={glass}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-bold">{tr("أكواد الإحالة للعملاء", "Customer referral codes")}</h2>
        <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={tr("بحث بالاسم أو الكود", "Search by name or code")} aria-label={tr("بحث", "Search")} className={`${input} w-full sm:w-64`} />
      </div>
      <div className="mt-4 space-y-2">
        {rows.length === 0 ? <Empty>{tr("لا توجد نتائج.", "No results.")}</Empty> : null}
        {rows.map((c) => (
          <div key={c.user_id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-xl border border-white/[0.06] bg-[#0b1020] p-3">
            <div className="min-w-0">
              <p className="truncate text-sm font-bold" dir="auto">{nameOf(c.user_id)}</p>
              <p className="mt-1 text-xs text-slate-400"><span dir="ltr">{c.code}</span> · {tr("إحالات ناجحة:", "Successful referrals:")} {num(total(c.user_id))}</p>
            </div>
            <button disabled={action.busy} onClick={() => void action.run(() => setCodeActive(c.user_id, !c.is_active), c.is_active ? l("تم إيقاف الكود.", "Code switched off.") : l("تم تفعيل الكود.", "Code switched on."))} className={`${outline} shrink-0 ${c.is_active ? "" : "text-amber-200"}`}>
              {c.is_active ? tr("إيقاف", "Switch off") : tr("تفعيل", "Switch on")}
            </button>
          </div>
        ))}
      </div>
    </section>
  );
}

function LogTab({ data, nameOf }: Shared) {
  const { tr, pick } = usePrefs();
  const when = useWhen();
  return (
    <section className={glass}>
      <h2 className="text-lg font-bold">{tr("سجل المكافآت الممنوحة", "Granted rewards log")}</h2>
      <div className="mt-4 space-y-2">
        {data.rewards.length === 0 ? <Empty>{tr("لم تُمنح مكافآت إحالة بعد.", "No referral rewards have been granted yet.")}</Empty> : null}
        {data.rewards.map((r) => (
          <div key={r.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-xl border border-white/[0.06] bg-[#0b1020] p-3 text-sm">
            <div className="min-w-0">
              <p className="truncate font-bold" dir="auto">{nameOf(r.user_id)}</p>
              <p className="mt-1 text-xs text-slate-400">#{r.tx_number} · {pick(sourceLabel(r.source))} · {when(r.created_at)}</p>
            </div>
            <span className="shrink-0 font-bold text-[#7df1ff]" dir="ltr">+{num(r.points)}</span>
          </div>
        ))}
      </div>
    </section>
  );
}
