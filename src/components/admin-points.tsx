import { Copy, Download, Lock, Pencil, Plus, Trash2 } from "lucide-react";
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useCallback, useEffect, useMemo, useState, type FormEvent, type ReactNode } from "react";
import type { ClientProfile } from "@/lib/portal-data";
import { usePrefs, type L } from "@/lib/preferences";
import {
  adjustWallet,
  CODE_KINDS,
  codeProblem,
  codesCsv,
  deletePointsRow,
  EMPTY_WALLET,
  freezeWallet,
  dailyPoints,
  generateCodes,
  insertPointsRows,
  loadAdminPoints,
  ORDER_STATUSES,
  orderStatus,
  reviewPackageOrder,
  reviewTask,
  RULE_LABELS,
  secureRandom,
  SERVICE_CATEGORIES,
  setRedemption,
  sourceLabel,
  updatePointsRow,
  type AdminPoints as Data,
  type PointsTable,
  type Redemption,
} from "@/lib/points";
import { area, input, outline, primary } from "./portal-sections";
import { ActionStatus, chip, Empty, glass, num, Tabs, usePointsAction, useWhen } from "./points-shared";

type Tab = "overview" | "settings" | "rewards" | "services" | "packages" | "codes" | "offers" | "wallets" | "log";
type Action = ReturnType<typeof usePointsAction>;
type Row = Record<string, unknown> & { id: string };
type Shared = { data: Data; action: Action; nameOf: (id: string | null) => string };

// ---------- one editor for every list the admin manages ----------
type FieldType = "text" | "textarea" | "number" | "bool" | "lines" | "url" | "select" | "datetime" | "multi";
type Field = { key: string; label: L; type: FieldType; required?: boolean; options?: (readonly [string, L])[]; on?: boolean; virtual?: boolean };
type Draft = Record<string, string | boolean | string[]>;

const toLocal = (iso: string) => {
  const d = new Date(iso);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
};

function toDraft(fields: Field[], row: Row | null): Draft {
  const draft: Draft = {};
  for (const f of fields) {
    const value = row?.[f.key];
    if (f.type === "bool") draft[f.key] = row ? value === true : f.on !== false;
    else if (f.type === "lines") draft[f.key] = Array.isArray(value) ? value.map(String).join("\n") : "";
    else if (f.type === "multi") draft[f.key] = Array.isArray(value) ? value.map(String) : [];
    else if (f.type === "datetime") draft[f.key] = typeof value === "string" ? toLocal(value) : "";
    else draft[f.key] = value === null || value === undefined ? "" : String(value);
  }
  return draft;
}

/** The stored values for a filled form: empty text becomes null, numbers, dates and lists are parsed. */
export function fromDraft(fields: Pick<Field, "key" | "type">[], draft: Draft): Record<string, unknown> {
  const values: Record<string, unknown> = {};
  for (const f of fields) {
    const raw = draft[f.key];
    const text = typeof raw === "string" ? raw.trim() : "";
    if (f.type === "bool") values[f.key] = raw === true;
    else if (f.type === "lines") values[f.key] = text.split("\n").map((l) => l.trim()).filter(Boolean);
    else if (f.type === "multi") values[f.key] = Array.isArray(raw) && raw.length ? raw : null;
    else if (f.type === "number") values[f.key] = text === "" || !Number.isFinite(Number(text)) ? null : Number(text);
    else if (f.type === "datetime") values[f.key] = text === "" || Number.isNaN(Date.parse(text)) ? null : new Date(text).toISOString();
    else values[f.key] = text || null;
  }
  return values;
}

function Crud({
  table,
  title,
  fields,
  rows,
  titleOf,
  metaOf,
  action,
  prepare,
  toolbar,
}: {
  table: PointsTable;
  title: L;
  fields: Field[];
  rows: Row[];
  titleOf: (row: Row) => string;
  metaOf: (row: Row) => string;
  action: Action;
  /** Checks the values and returns the rows to insert, or the reason they cannot be saved. */
  prepare?: (values: Record<string, unknown>, isNew: boolean) => Record<string, unknown>[] | L;
  toolbar?: ReactNode;
}) {
  const { tr, pick } = usePrefs();
  const [editing, setEditing] = useState<Row | "new" | null>(null);
  const [draft, setDraft] = useState<Draft>({});
  const [problem, setProblem] = useState<L | null>(null);
  const shown = fields.filter((f) => editing === "new" || !f.virtual);

  const start = (row: Row | "new") => {
    action.clear();
    setProblem(null);
    setEditing(row);
    setDraft(toDraft(fields, row === "new" ? null : row));
  };
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!editing) return;
    const isNew = editing === "new";
    const all = fromDraft(shown, draft);
    const prepared = prepare ? prepare(all, isNew) : [all];
    if (!Array.isArray(prepared)) return setProblem(prepared);
    setProblem(null);
    const stored = prepared.map((values) => Object.fromEntries(Object.entries(values).filter(([key]) => !fields.find((f) => f.key === key)?.virtual)));
    const first = stored[0];
    if (!first) return;
    const saved = await action.run(() => (isNew ? insertPointsRows(table, stored) : updatePointsRow(table, { id: editing.id }, first)), { ar: "تم الحفظ.", en: "Saved." });
    if (saved) setEditing(null);
  };

  return (
    <section className={glass}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-bold">
          {pick(title)} <span className="text-sm font-normal text-slate-500">({rows.length})</span>
        </h2>
        <div className="flex flex-wrap gap-2">
          {toolbar}
          <button onClick={() => start("new")} className={primary}>
            <Plus className="size-4" /> {tr("إضافة", "Add")}
          </button>
        </div>
      </div>
      {editing ? (
        <form onSubmit={(e) => void submit(e)} className="mt-4 grid gap-3 rounded-xl border border-white/[0.06] bg-[#0b1020] p-4 sm:grid-cols-2">
          {shown.map((f) => {
            const value = draft[f.key];
            const set = (next: string | boolean | string[]) => setDraft((d) => ({ ...d, [f.key]: next }));
            if (f.type === "bool")
              return (
                <label key={f.key} className="flex items-center gap-3 text-sm sm:col-span-2">
                  <input type="checkbox" checked={value === true} onChange={(e) => set(e.target.checked)} className="size-4" />
                  {pick(f.label)}
                </label>
              );
            if (f.type === "multi") {
              const picked = Array.isArray(value) ? value : [];
              return (
                <fieldset key={f.key} className="grid gap-2 text-sm sm:col-span-2">
                  <legend className="mb-2">{pick(f.label)}</legend>
                  {(f.options ?? []).length === 0 ? <p className="text-xs text-slate-500">{tr("لا توجد عناصر للاختيار.", "Nothing to choose from.")}</p> : null}
                  <div className="flex flex-wrap gap-x-5 gap-y-2">
                    {(f.options ?? []).map(([id, label]) => (
                      <label key={id} className="flex items-center gap-2">
                        <input type="checkbox" checked={picked.includes(id)} onChange={(e) => set(e.target.checked ? [...picked, id] : picked.filter((p) => p !== id))} className="size-4" />
                        {pick(label)}
                      </label>
                    ))}
                  </div>
                </fieldset>
              );
            }
            const wide = f.type === "textarea" || f.type === "lines" || f.type === "url";
            const text = typeof value === "string" ? value : "";
            return (
              <label key={f.key} className={`grid gap-2 text-sm ${wide ? "sm:col-span-2" : ""}`}>
                {pick(f.label)}
                {f.type === "textarea" || f.type === "lines" ? (
                  <textarea rows={3} required={f.required === true} value={text} onChange={(e) => set(e.target.value)} className={area} />
                ) : f.type === "select" ? (
                  <select required={f.required === true} value={text} onChange={(e) => set(e.target.value)} className={input}>
                    <option value="">{tr("— اختر —", "— choose —")}</option>
                    {(f.options ?? []).map(([id, label]) => (
                      <option key={id} value={id}>{pick(label)}</option>
                    ))}
                  </select>
                ) : (
                  <input
                    type={f.type === "number" ? "number" : f.type === "url" ? "url" : f.type === "datetime" ? "datetime-local" : "text"}
                    {...(f.type === "number" ? { min: "0", step: "any" } : {})}
                    {...(f.type === "url" ? { dir: "ltr" } : {})}
                    required={f.required === true}
                    value={text}
                    onChange={(e) => set(e.target.value)}
                    className={input}
                  />
                )}
              </label>
            );
          })}
          {problem ? <p role="alert" className="text-sm text-red-200 sm:col-span-2">{pick(problem)}</p> : null}
          <div className="flex flex-wrap gap-3 sm:col-span-2">
            <button disabled={action.busy} className={primary}>{action.busy ? tr("جارٍ الحفظ...", "Saving...") : tr("حفظ", "Save")}</button>
            <button type="button" onClick={() => setEditing(null)} className={outline}>{tr("إلغاء", "Cancel")}</button>
          </div>
        </form>
      ) : null}
      <div className="mt-4 space-y-3">
        {rows.length === 0 ? <Empty>{tr("لا يوجد شيء هنا بعد. اضغط «إضافة» للبدء.", "Nothing here yet. Press Add to start.")}</Empty> : null}
        {rows.map((row) => (
          <div key={row.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-xl border border-white/[0.06] bg-[#0b1020] p-4">
            <div className="min-w-0">
              <h3 className="truncate text-sm font-bold"><bdi>{titleOf(row)}</bdi></h3>
              <p className="mt-1 text-xs text-slate-400">
                {metaOf(row)}
                {row["is_active"] === false ? ` · ${tr("متوقف", "Off")}` : ""}
              </p>
            </div>
            <div className="flex shrink-0 gap-2">
              <button onClick={() => start(row)} aria-label={tr("تعديل", "Edit")} className="grid size-9 place-items-center rounded-lg border border-white/10">
                <Pencil className="size-4" />
              </button>
              <button
                disabled={action.busy}
                aria-label={tr("حذف", "Delete")}
                onClick={() => {
                  if (window.confirm(tr("حذف هذا العنصر نهائيًا؟ سجل العمليات السابقة يبقى كما هو.", "Delete this item permanently? Past transactions stay as they are.")))
                    void action.run(() => deletePointsRow(table, row.id), { ar: "تم الحذف.", en: "Deleted." });
                }}
                className="grid size-9 place-items-center rounded-lg border border-red-400/30 text-red-200 disabled:opacity-60"
              >
                <Trash2 className="size-4" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

const l = (ar: string, en: string): L => ({ ar, en });
const active: Field = { key: "is_active", label: l("نشط", "Active"), type: "bool" };
const order: Field = { key: "sort_order", label: l("ترتيب الظهور", "Display order"), type: "number" };
const discountTypes = [["percent", l("نسبة مئوية %", "Percentage %")], ["fixed", l("عدد نقاط ثابت", "Fixed points")]] as const;
const withOrder = (values: Record<string, unknown>) => [{ ...values, sort_order: values["sort_order"] ?? 0 }];
const asRows = (list: object[]) => list as Row[];
const str = (value: unknown) => (typeof value === "string" ? value : value === null || value === undefined ? "" : String(value));

// ---------- the section ----------
export function AdminPoints({ clients }: { clients: ClientProfile[] }) {
  const { tr } = usePrefs();
  const [data, setData] = useState<Data | null>(null);
  const [failed, setFailed] = useState(false);
  const [tab, setTab] = useState<Tab>("overview");

  const reload = useCallback(() => {
    loadAdminPoints()
      .then((next) => {
        setData(next);
        setFailed(false);
      })
      .catch((cause: unknown) => {
        console.error("[admin points] failed to load", cause);
        setFailed(true);
      });
  }, []);
  useEffect(reload, [reload]);
  const action = usePointsAction(reload);
  const names = useMemo(() => new Map(clients.map((c) => [c.id, c.full_name])), [clients]);
  const nameOf = useCallback((id: string | null) => (id ? (names.get(id) ?? id.slice(0, 8)) : "—"), [names]);

  if (failed && !data)
    return (
      <section className={`${glass} mx-auto max-w-[1500px]`}>
        <p className="text-sm text-red-200">{tr("تعذّر تحميل بيانات النقاط.", "Could not load the points data.")}</p>
        <button onClick={reload} className={`${outline} mt-4`}>{tr("إعادة المحاولة", "Retry")}</button>
      </section>
    );
  if (!data) return <p className="p-8 text-center text-sm text-slate-400">{tr("جارٍ التحميل...", "Loading...")}</p>;

  const o = data.overview;
  const tabs = [
    ["overview", l("نظرة عامة", "Overview")],
    ["settings", l("إعدادات النقاط", "Points settings")],
    ["rewards", l("المكافآت والمهام", "Rewards & tasks"), o.pending_tasks],
    ["services", l("الخدمات بالنقاط", "Services & redemption"), o.pending_redemptions],
    ["packages", l("الباقات", "Packages"), o.pending_orders],
    ["codes", l("الأكواد", "Codes")],
    ["offers", l("الخصومات والحملات", "Discounts & campaigns")],
    ["wallets", l("محافظ العملاء", "Customer wallets")],
    ["log", l("سجل العمليات", "Transactions log")],
  ] as const;
  const shared: Shared = { data, action, nameOf };

  return (
    <div className="mx-auto grid max-w-[1500px] gap-5">
      <Tabs tabs={tabs} active={tab} onChange={(next) => (action.clear(), setTab(next))} />
      <ActionStatus action={action} />
      {tab === "overview" ? <OverviewTab data={data} /> : null}
      {tab === "settings" ? <SettingsTab {...shared} /> : null}
      {tab === "rewards" ? <RewardsTab {...shared} /> : null}
      {tab === "services" ? <ServicesTab {...shared} /> : null}
      {tab === "packages" ? <PackagesTab {...shared} /> : null}
      {tab === "codes" ? <CodesTab {...shared} clients={clients} /> : null}
      {tab === "offers" ? <OffersTab {...shared} /> : null}
      {tab === "wallets" ? <WalletsTab {...shared} clients={clients} /> : null}
      {tab === "log" ? <LogTab {...shared} /> : null}
    </div>
  );
}

function OverviewTab({ data }: { data: Data }) {
  const { tr, pick } = usePrefs();
  const o = data.overview;
  const [days, setDays] = useState<7 | 30 | 90>(30);
  const series = dailyPoints(data.transactions, days, Date.now());
  const stats = [
    [tr("إجمالي النقاط الممنوحة", "Points granted"), o.granted],
    [tr("إجمالي النقاط المستخدمة", "Points used"), o.used],
    [tr("النقاط المتبقية لدى العملاء", "Points left with customers"), o.outstanding],
    [tr("العملاء المشاركون", "Participating customers"), o.participants],
    [tr("عمليات الشحن", "Top-ups"), o.topups],
    [tr("عمليات الاستبدال", "Redemptions"), o.redemptions],
    [tr("استخدامات الأكواد", "Code uses"), o.code_uses],
    [tr("خصومات مُنحت (نقاط)", "Discounts given (points)"), o.discount_given],
    [tr("باقات نشطة", "Active packages"), o.active_packages],
    [tr("أكواد نشطة", "Active codes"), o.active_codes],
    [tr("عروض نشطة", "Active offers"), o.active_offers],
    [tr("بانتظار مراجعتك", "Waiting for your review"), o.pending_tasks + o.pending_orders + o.pending_redemptions],
  ] as const;
  const bars = (items: { label: string; n: number; points: number }[], empty: string) => {
    const max = Math.max(...items.map((i) => i.points), 1);
    return items.length === 0 ? (
      <Empty>{empty}</Empty>
    ) : (
      <div className="space-y-3">
        {items.map((item) => (
          <div key={item.label}>
            <div className="flex items-center justify-between gap-3 text-sm">
              <span className="min-w-0 truncate">{item.label}</span>
              <span className="shrink-0 text-slate-400">{num(item.points)} · {num(item.n)}×</span>
            </div>
            <div className="mt-1.5 h-2 rounded-full bg-white/[0.06]">
              <div className="h-2 rounded-full bg-linear-to-l from-[#00E5FF] to-[#8B5CF6]" style={{ width: `${Math.max((item.points / max) * 100, 2)}%` }} />
            </div>
          </div>
        ))}
      </div>
    );
  };
  return (
    <div className="grid gap-5">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4">
        {stats.map(([label, value]) => (
          <div key={label} className={glass}>
            <div className="text-2xl font-extrabold text-[#7df1ff]">{num(value)}</div>
            <div className="mt-1 text-sm text-slate-300">{label}</div>
          </div>
        ))}
      </div>
      <section className={glass}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-bold">{tr("النقاط الممنوحة مقابل المستخدمة", "Points granted vs used")}</h2>
          <div className="flex gap-2" role="group" aria-label={tr("الفترة", "Period")}>
            {([7, 30, 90] as const).map((d) => (
              <button key={d} onClick={() => setDays(d)} aria-pressed={days === d}
                className={`h-8 rounded-lg border px-3 text-xs ${days === d ? "border-[#00E5FF]/40 bg-[#00E5FF]/10 text-[#7df1ff]" : "border-white/10 text-slate-300"}`}>
                {tr(`${d} يومًا`, `${d} days`)}
              </button>
            ))}
          </div>
        </div>
        {series.some((d) => d.granted || d.used) ? (
          <div className="mt-4 h-64" dir="ltr" data-testid="points-chart">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={series} margin={{ top: 4, right: 4, left: -12, bottom: 0 }}>
                <CartesianGrid stroke="rgba(255,255,255,.06)" vertical={false} />
                <XAxis dataKey="day" tickFormatter={(d: string) => d.slice(5)} tick={{ fill: "#94a3b8", fontSize: 11 }} tickLine={false} axisLine={false} minTickGap={16} />
                <YAxis tick={{ fill: "#94a3b8", fontSize: 11 }} tickLine={false} axisLine={false} allowDecimals={false} />
                <Tooltip cursor={{ fill: "rgba(255,255,255,.04)" }} contentStyle={{ background: "#0b1020", border: "1px solid rgba(255,255,255,.1)", borderRadius: 12, color: "#e2e8f0" }} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="granted" name={tr("ممنوحة", "Granted")} fill="#00E5FF" radius={[4, 4, 0, 0]} />
                <Bar dataKey="used" name={tr("مستخدمة", "Used")} fill="#8B5CF6" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <div className="mt-4"><Empty>{tr("لا توجد عمليات نقاط في هذه الفترة.", "No points activity in this period.")}</Empty></div>
        )}
        {data.transactions.length >= 1000 ? (
          <p className="mt-2 text-xs text-slate-500">{tr("الرسم يعتمد على آخر 1000 عملية.", "The chart covers the latest 1,000 transactions.")}</p>
        ) : null}
      </section>
      <div className="grid gap-5 xl:grid-cols-2">
        <section className={glass}>
          <h2 className="mb-4 text-lg font-bold">{tr("أكثر الخدمات استخدامًا بالنقاط", "Most redeemed services")}</h2>
          {bars(o.top_services.map((s) => ({ label: s.title, n: s.n, points: s.points })), tr("لا توجد عمليات استبدال بعد.", "No redemptions yet."))}
        </section>
        <section className={glass}>
          <h2 className="mb-4 text-lg font-bold">{tr("أكثر طرق الحصول على النقاط", "Top ways points are earned")}</h2>
          {bars(o.top_sources.map((s) => ({ label: pick(sourceLabel(s.source)), n: s.n, points: s.points })), tr("لم تُمنح أي نقاط بعد.", "No points granted yet."))}
        </section>
      </div>
    </div>
  );
}

function SettingsTab({ data, action }: Shared) {
  const { tr, pick } = usePrefs();
  const s = data.settings;
  const [form, setForm] = useState({
    is_enabled: s?.is_enabled ?? true,
    name_ar: s?.name_ar ?? "",
    name_en: s?.name_en ?? "",
    max_balance: s?.max_balance ? String(s.max_balance) : "",
    new_customer_days: String(s?.new_customer_days ?? 30),
    policy_ar: s?.policy_ar ?? "",
    policy_en: s?.policy_en ?? "",
  });
  const [rules, setRules] = useState(() => Object.fromEntries(data.rules.map((r) => [r.key, { points: String(r.points), is_enabled: r.is_enabled }])));
  const text = (key: "name_ar" | "name_en" | "max_balance" | "new_customer_days" | "policy_ar" | "policy_en") => ({
    value: form[key],
    onChange: (e: { target: { value: string } }) => setForm((f) => ({ ...f, [key]: e.target.value })),
  });
  const saveSettings = (event: FormEvent) => {
    event.preventDefault();
    void action.run(
      () =>
        updatePointsRow("at_point_settings", { id: 1 }, {
          is_enabled: form.is_enabled,
          name_ar: form.name_ar.trim() || "AT_POINT",
          name_en: form.name_en.trim() || "AT_POINT",
          max_balance: Number(form.max_balance) > 0 ? Math.floor(Number(form.max_balance)) : null,
          new_customer_days: Math.max(Math.floor(Number(form.new_customer_days)) || 30, 1),
          policy_ar: form.policy_ar.trim() || null,
          policy_en: form.policy_en.trim() || null,
          updated_at: new Date().toISOString(),
        }),
      { ar: "تم حفظ الإعدادات.", en: "Settings saved." },
    );
  };
  const saveRules = (event: FormEvent) => {
    event.preventDefault();
    void action.run(async () => {
      for (const [key, rule] of Object.entries(rules)) {
        await updatePointsRow("at_point_earn_rules", { key }, { points: Math.max(Math.floor(Number(rule.points)) || 0, 0), is_enabled: rule.is_enabled });
      }
    }, { ar: "تم حفظ المكافآت التلقائية.", en: "Automatic rewards saved." });
  };
  return (
    <div className="grid gap-5">
      <form onSubmit={saveSettings} className={`${glass} grid gap-4 sm:grid-cols-2`}>
        <h2 className="text-lg font-bold sm:col-span-2">{tr("إعدادات عامة", "General settings")}</h2>
        <label className="flex items-center gap-3 text-sm sm:col-span-2">
          <input type="checkbox" checked={form.is_enabled} onChange={(e) => setForm((f) => ({ ...f, is_enabled: e.target.checked }))} className="size-4" />
          {tr("نظام النقاط مفعّل للعملاء", "The points system is on for customers")}
        </label>
        <label className="grid gap-2 text-sm">{tr("اسم النقاط بالعربية", "Points name in Arabic")}<input {...text("name_ar")} required className={input} /></label>
        <label className="grid gap-2 text-sm">{tr("اسم النقاط بالإنجليزية", "Points name in English")}<input {...text("name_en")} required className={input} /></label>
        <label className="grid gap-2 text-sm">{tr("الحد الأقصى للرصيد (اتركه فارغًا لعدم التحديد)", "Maximum balance (leave empty for no limit)")}<input type="number" min="1" {...text("max_balance")} className={input} /></label>
        <label className="grid gap-2 text-sm">{tr("عدد الأيام التي يُعد فيها الحساب جديدًا (للأكواد الترحيبية والدعوات)", "Days an account counts as new (welcome codes and invites)")}<input type="number" min="1" required {...text("new_customer_days")} className={input} /></label>
        <label className="grid gap-2 text-sm sm:col-span-2">{tr("سياسة الاستبدال والاسترجاع بالعربية", "Redemption & refund policy in Arabic")}<textarea rows={3} {...text("policy_ar")} className={area} /></label>
        <label className="grid gap-2 text-sm sm:col-span-2">{tr("سياسة الاستبدال والاسترجاع بالإنجليزية", "Redemption & refund policy in English")}<textarea rows={3} {...text("policy_en")} className={area} /></label>
        <button disabled={action.busy} className={`${primary} justify-self-start`}>{tr("حفظ الإعدادات", "Save settings")}</button>
      </form>

      <form onSubmit={saveRules} className={glass}>
        <h2 className="text-lg font-bold">{tr("المكافآت التلقائية", "Automatic rewards")}</h2>
        <p className="mt-1 text-sm text-slate-400">{tr("حدّد عدد النقاط لكل حدث وفعّله. المكافأة المتوقفة أو التي قيمتها صفر لا تُمنح.", "Set the points for each event and switch it on. A reward that is off or set to zero is never granted.")}</p>
        <div className="mt-4 space-y-2">
          {Object.keys(RULE_LABELS).map((key) => {
            const rule = rules[key];
            if (!rule) return null;
            const label = pick(RULE_LABELS[key] ?? l(key, key));
            return (
              <div key={key} className="grid grid-cols-[minmax(0,1fr)_7rem_auto] items-center gap-3 rounded-xl border border-white/[0.06] bg-[#0b1020] p-3">
                <span className="min-w-0 text-sm">{label}</span>
                <input type="number" min="0" step="1" aria-label={`${label}: ${tr("النقاط", "points")}`} value={rule.points} onChange={(e) => setRules((r) => ({ ...r, [key]: { ...rule, points: e.target.value } }))} className={input} />
                <label className="flex items-center gap-2 text-sm">
                  <input type="checkbox" checked={rule.is_enabled} onChange={(e) => setRules((r) => ({ ...r, [key]: { ...rule, is_enabled: e.target.checked } }))} className="size-4" />
                  {tr("مفعّل", "On")}
                </label>
              </div>
            );
          })}
        </div>
        <button disabled={action.busy} className={`${primary} mt-4`}>{tr("حفظ المكافآت", "Save rewards")}</button>
      </form>
    </div>
  );
}

/** Approve or reject one waiting item, with an optional note for the customer. */
function Review({ action, onDecide }: { action: Action; onDecide: (approve: boolean, note: string) => Promise<unknown> }) {
  const { tr } = usePrefs();
  const [note, setNote] = useState("");
  const decide = (approve: boolean) => void action.run(() => onDecide(approve, note).then(() => undefined), approve ? { ar: "تم الاعتماد وإضافة النقاط.", en: "Approved and points added." } : { ar: "تم الرفض.", en: "Rejected." });
  return (
    <div className="mt-3 grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto_auto]">
      <input value={note} onChange={(e) => setNote(e.target.value)} placeholder={tr("ملاحظة للعميل (اختياري)", "Note for the customer (optional)")} aria-label={tr("ملاحظة للعميل", "Note for the customer")} className={input} />
      <button disabled={action.busy} onClick={() => decide(true)} className={primary}>{tr("اعتماد", "Approve")}</button>
      <button disabled={action.busy} onClick={() => decide(false)} className={`${outline} text-red-200`}>{tr("رفض", "Reject")}</button>
    </div>
  );
}

function RewardsTab({ data, action, nameOf }: Shared) {
  const { tr, pick } = usePrefs();
  const when = useWhen();
  const fields: Field[] = [
    { key: "title_ar", label: l("اسم المهمة بالعربية", "Task name in Arabic"), type: "text", required: true },
    { key: "title_en", label: l("اسم المهمة بالإنجليزية", "Task name in English"), type: "text" },
    { key: "platform", label: l("اسم المنصة", "Platform name"), type: "text" },
    { key: "points", label: l("عدد النقاط", "Points"), type: "number", required: true },
    { key: "url", label: l("رابط المنصة", "Platform link"), type: "url" },
    { key: "instructions_ar", label: l("تعليمات وطريقة التحقق بالعربية", "Instructions & how it is verified, in Arabic"), type: "textarea" },
    { key: "instructions_en", label: l("تعليمات وطريقة التحقق بالإنجليزية", "Instructions & how it is verified, in English"), type: "textarea" },
    order,
    active,
  ];
  const titles = new Map(data.tasks.map((t) => [t.id, t]));
  const sorted = [...data.submissions].sort((a, b) => Number(b.status === "pending") - Number(a.status === "pending"));
  return (
    <div className="grid gap-5">
      <Crud table="at_point_tasks" title={l("مهام التواصل الاجتماعي", "Social tasks")} fields={fields} rows={asRows(data.tasks)} action={action} prepare={withOrder}
        titleOf={(r) => str(r["title_ar"])} metaOf={(r) => `${str(r["platform"])} · +${num(Number(r["points"]))}`} />
      <section className={glass}>
        <h2 className="text-lg font-bold">{tr("مهام أرسلها العملاء", "Tasks customers sent")}</h2>
        <p className="mt-1 text-sm text-slate-400">{tr("كل عميل يحصل على مكافأة المهمة مرة واحدة، وبعد اعتمادك فقط.", "Each customer gets a task's reward once, and only after you approve it.")}</p>
        <div className="mt-4 space-y-3">
          {sorted.length === 0 ? <Empty>{tr("لا توجد مهام مرسلة.", "Nothing has been sent.")}</Empty> : null}
          {sorted.map((s) => {
            const task = titles.get(s.task_id);
            return (
              <div key={s.id} className="rounded-xl border border-white/[0.06] bg-[#0b1020] p-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="text-sm font-bold">{nameOf(s.user_id)} — {task?.title_ar ?? ""}</h3>
                    <p className="mt-1 text-xs text-slate-400">{when(s.created_at)}{task ? ` · +${num(task.points)}` : ""}</p>
                    <p className="mt-2 text-sm break-all text-slate-200"><bdi>{s.proof}</bdi></p>
                    {s.admin_note ? <p className="mt-1 text-xs text-slate-400">{s.admin_note}</p> : null}
                  </div>
                  <span className={`${chip} bg-[#8B5CF6]/15 text-[#c9b8ff]`}>{pick(orderStatus(s.status))}</span>
                </div>
                {s.status === "pending" ? <Review action={action} onDecide={(approve, note) => reviewTask(s.id, approve, note)} /> : null}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}

function RedemptionRow({ r, action, nameOf }: { r: Redemption; action: Action; nameOf: Shared["nameOf"] }) {
  const { tr, pick } = usePrefs();
  const when = useWhen();
  const [status, setStatus] = useState(r.status);
  const [note, setNote] = useState(r.admin_note ?? "");
  const [url, setUrl] = useState(r.delivery_url ?? "");
  const closed = r.status === "rejected";
  const save = (event: FormEvent) => {
    event.preventDefault();
    if (status === "rejected" && !window.confirm(tr(`رفض الطلب وإرجاع ${num(r.points)} نقطة للعميل؟`, `Reject the order and return ${num(r.points)} points to the customer?`))) return;
    void action.run(() => setRedemption(r.id, status, note, url).then(() => undefined), { ar: "تم تحديث الطلب.", en: "Order updated." });
  };
  return (
    <div className="rounded-xl border border-white/[0.06] bg-[#0b1020] p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="text-sm font-bold">#{r.order_number} · {r.service_title}</h3>
          <p className="mt-1 text-xs text-slate-400">
            {nameOf(r.user_id)} · {num(r.points)} {tr("نقطة", "points")}{r.discount_points ? ` (${tr("خصم", "discount")} ${num(r.discount_points)})` : ""} · {when(r.created_at)}
          </p>
          {r.details ? <p className="mt-2 text-sm whitespace-pre-wrap text-slate-200">{r.details}</p> : null}
        </div>
        <span className={`${chip} bg-[#8B5CF6]/15 text-[#c9b8ff]`}>{pick(orderStatus(r.status))}</span>
      </div>
      {closed ? (
        r.admin_note ? <p className="mt-2 text-xs text-slate-400">{r.admin_note}</p> : null
      ) : (
        <form onSubmit={save} className="mt-3 grid gap-2 lg:grid-cols-[10rem_minmax(0,1fr)_minmax(0,1fr)_auto]">
          <select value={status} onChange={(e) => setStatus(e.target.value)} aria-label={tr("حالة الطلب", "Order status")} className={input}>
            {Object.entries(ORDER_STATUSES).filter(([key]) => !(r.status === "completed" && key === "rejected")).map(([key, label]) => (
              <option key={key} value={key}>{pick(label)}</option>
            ))}
          </select>
          <input value={note} onChange={(e) => setNote(e.target.value)} placeholder={tr("ملاحظة للعميل", "Note for the customer")} aria-label={tr("ملاحظة للعميل", "Note for the customer")} className={input} />
          <input value={url} onChange={(e) => setUrl(e.target.value)} type="url" dir="ltr" placeholder={tr("رابط الاستلام أو التنزيل", "Delivery or download link")} aria-label={tr("رابط الاستلام", "Delivery link")} className={input} />
          <button disabled={action.busy} className={primary}>{tr("حفظ", "Save")}</button>
        </form>
      )}
    </div>
  );
}

function ServicesTab({ data, action, nameOf }: Shared) {
  const { tr, pick } = usePrefs();
  const fields: Field[] = [
    { key: "category", label: l("نوع الخدمة", "Service type"), type: "select", required: true, options: Object.entries(SERVICE_CATEGORIES) },
    { key: "points_price", label: l("السعر بالنقاط", "Price in points"), type: "number", required: true },
    { key: "title_ar", label: l("الاسم بالعربية", "Name in Arabic"), type: "text", required: true },
    { key: "title_en", label: l("الاسم بالإنجليزية", "Name in English"), type: "text" },
    { key: "description_ar", label: l("الوصف وشروط الطلب بالعربية", "Description & order terms in Arabic"), type: "textarea" },
    { key: "description_en", label: l("الوصف وشروط الطلب بالإنجليزية", "Description & order terms in English"), type: "textarea" },
    { key: "image_url", label: l("رابط الصورة", "Image link"), type: "url" },
    { key: "preview_url", label: l("رابط المعاينة (للمواقع الجاهزة)", "Preview link (ready-made sites)"), type: "url" },
    order,
    { ...active, label: l("الاستبدال مفعّل", "Redemption on") },
  ];
  return (
    <div className="grid gap-5">
      <Crud table="at_point_services" title={l("الخدمات المتاحة بالنقاط", "Services available for points")} fields={fields} rows={asRows(data.services)} action={action} prepare={withOrder}
        titleOf={(r) => str(r["title_ar"])} metaOf={(r) => `${pick(SERVICE_CATEGORIES[str(r["category"])] ?? l("", ""))} · ${num(Number(r["points_price"]))} ${tr("نقطة", "points")}`} />
      <section className={glass}>
        <h2 className="text-lg font-bold">{tr("طلبات الاستبدال", "Redemption orders")}</h2>
        <div className="mt-4 space-y-3">
          {data.redemptions.length === 0 ? <Empty>{tr("لا توجد طلبات استبدال بعد.", "No redemption orders yet.")}</Empty> : null}
          {data.redemptions.map((r) => (
            <RedemptionRow key={`${r.id}-${r.status}`} r={r} action={action} nameOf={nameOf} />
          ))}
        </div>
      </section>
    </div>
  );
}

function PackagesTab({ data, action, nameOf }: Shared) {
  const { tr, pick } = usePrefs();
  const when = useWhen();
  const fields: Field[] = [
    { key: "name_ar", label: l("اسم الباقة بالعربية", "Package name in Arabic"), type: "text", required: true },
    { key: "name_en", label: l("اسم الباقة بالإنجليزية", "Package name in English"), type: "text" },
    { key: "points", label: l("عدد النقاط", "Points"), type: "number", required: true },
    { key: "bonus_points", label: l("نقاط إضافية (مكافأة)", "Bonus points"), type: "number" },
    { key: "price", label: l("السعر النقدي (فارغ = مجانية)", "Cash price (empty = free)"), type: "number" },
    { key: "currency", label: l("العملة", "Currency"), type: "text" },
    { key: "max_per_user", label: l("أقصى عدد مرات لكل عميل (فارغ = بلا حد)", "Limit per customer (empty = no limit)"), type: "number" },
    { key: "color", label: l("اللون المميز (مثل ‎#00E5FF)", "Accent colour (e.g. #00E5FF)"), type: "text" },
    { key: "features", label: l("المميزات (كل ميزة في سطر)", "Features (one per line)"), type: "lines" },
    order,
    active,
  ];
  const sorted = [...data.orders].sort((a, b) => Number(b.status === "pending") - Number(a.status === "pending"));
  return (
    <div className="grid gap-5">
      <Crud table="at_point_packages" title={l("باقات النقاط", "Points packages")} fields={fields} rows={asRows(data.packages)} action={action}
        prepare={(v) => [{ ...v, sort_order: v["sort_order"] ?? 0, bonus_points: v["bonus_points"] ?? 0, currency: v["currency"] ?? "EGP" }]}
        titleOf={(r) => str(r["name_ar"])} metaOf={(r) => `${num(Number(r["points"]))} ${tr("نقطة", "points")} · ${r["price"] ? `${num(Number(r["price"]))} ${str(r["currency"])}` : tr("مجانية", "Free")}`} />
      <section className={glass}>
        <h2 className="text-lg font-bold">{tr("طلبات الباقات", "Package orders")}</h2>
        <p className="mt-1 text-sm text-slate-400">{tr("تُضاف النقاط للعميل عند اعتمادك للطلب فقط، بعد التأكد من الدفع إن كانت الباقة مدفوعة.", "Points are added only when you approve the order, after you have confirmed payment for a paid package.")}</p>
        <div className="mt-4 space-y-3">
          {sorted.length === 0 ? <Empty>{tr("لا توجد طلبات باقات بعد.", "No package orders yet.")}</Empty> : null}
          {sorted.map((o) => (
            <div key={o.id} className="rounded-xl border border-white/[0.06] bg-[#0b1020] p-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <h3 className="text-sm font-bold">#{o.order_number} · {o.package_name}</h3>
                  <p className="mt-1 text-xs text-slate-400">
                    {nameOf(o.user_id)} · {num(o.points)} {tr("نقطة", "points")} · {o.price ? `${num(o.price)} ${o.currency ?? ""}` : tr("مجانية", "Free")} · {when(o.created_at)}
                  </p>
                  {o.payment_note ? <p className="mt-2 text-sm text-slate-200">{o.payment_note}</p> : null}
                  {o.admin_note ? <p className="mt-1 text-xs text-slate-400">{o.admin_note}</p> : null}
                </div>
                <span className={`${chip} bg-[#8B5CF6]/15 text-[#c9b8ff]`}>{pick(orderStatus(o.status))}</span>
              </div>
              {o.status === "pending" ? <Review action={action} onDecide={(approve, note) => reviewPackageOrder(o.id, approve, note)} /> : null}
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

function CodesTab({ data, action, nameOf, clients }: Shared & { clients: ClientProfile[] }) {
  const { tr, pick } = usePrefs();
  const when = useWhen();
  const [copied, setCopied] = useState(false);
  const serviceOptions = data.services.map((s) => [s.id, l(s.title_ar, s.title_en ?? s.title_ar)] as const);
  const fields: Field[] = [
    { key: "code", label: l("رمز الكود (اتركه فارغًا لإنشاء أكواد عشوائية)", "Code (leave empty to generate random codes)"), type: "text" },
    { key: "kind", label: l("نوع الكود", "Code type"), type: "select", required: true, options: Object.entries(CODE_KINDS) },
    { key: "count", label: l("عدد الأكواد العشوائية", "Number of random codes"), type: "number", virtual: true },
    { key: "prefix", label: l("بادئة الأكواد العشوائية", "Prefix for random codes"), type: "text", virtual: true },
    { key: "points", label: l("عدد النقاط الممنوحة", "Points granted"), type: "number" },
    { key: "package_id", label: l("الباقة (لكود الباقة)", "Package (for a package code)"), type: "select", options: data.packages.map((p) => [p.id, l(p.name_ar, p.name_en ?? p.name_ar)] as const) },
    { key: "discount_type", label: l("نوع الخصم (لكود الخصم)", "Discount type (for a discount code)"), type: "select", options: [...discountTypes] },
    { key: "discount_value", label: l("قيمة الخصم", "Discount value"), type: "number" },
    { key: "starts_at", label: l("تاريخ البداية", "Start date"), type: "datetime" },
    { key: "ends_at", label: l("تاريخ النهاية", "End date"), type: "datetime" },
    { key: "max_uses", label: l("إجمالي مرات الاستخدام (فارغ = بلا حد)", "Total uses (empty = no limit)"), type: "number" },
    { key: "max_uses_per_user", label: l("مرات الاستخدام لكل عميل", "Uses per customer"), type: "number" },
    { key: "min_order_points", label: l("الحد الأدنى لقيمة الطلب بالنقاط", "Minimum order in points"), type: "number" },
    { key: "user_id", label: l("مخصص لعميل معين", "For one customer only"), type: "select", options: clients.map((c) => [c.id, l(c.full_name, c.full_name)] as const) },
    { key: "batch", label: l("اسم المجموعة أو الحملة", "Batch or campaign name"), type: "text" },
    { key: "service_ids", label: l("الخدمات التي يعمل عليها كود الخصم (بلا اختيار = الكل)", "Services a discount code works on (none = all)"), type: "multi", options: serviceOptions },
    { key: "stackable", label: l("يمكن جمعه مع العروض", "Can be combined with offers"), type: "bool", on: false },
    active,
  ];
  const prepare = (v: Record<string, unknown>, isNew: boolean): Record<string, unknown>[] | L => {
    const problem = codeProblem(v);
    if (problem) return problem;
    const base = { ...v, max_uses_per_user: v["max_uses_per_user"] ?? 1 };
    const typed = str(v["code"]).toUpperCase().replace(/\s+/g, "");
    if (typed) return typed.length < 4 || typed.length > 40 ? l("رمز الكود من 4 إلى 40 حرفًا.", "A code is 4 to 40 characters.") : [{ ...base, code: typed }];
    if (!isNew) return l("اكتب رمز الكود.", "Enter the code.");
    return generateCodes(Number(v["count"]) || 1, str(v["prefix"]), secureRandom).map((code) => ({ ...base, code }));
  };
  const live = data.codes.filter((c) => c.is_active);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(live.map((c) => c.code).join("\n"));
      setCopied(true);
    } catch (cause) {
      console.error("[admin points] copy failed", cause);
    }
  };
  const exportCsv = () => {
    const url = URL.createObjectURL(new Blob([`\uFEFF${codesCsv(data.codes)}`], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "at-point-codes.csv";
    a.click();
    URL.revokeObjectURL(url);
  };
  const describe = (r: Row) => {
    const kind = pick(CODE_KINDS[str(r["kind"])] ?? l("", ""));
    const value = r["kind"] === "discount" ? (r["discount_type"] === "percent" ? `${str(r["discount_value"])}%` : `-${str(r["discount_value"])}`) : r["points"] ? `+${num(Number(r["points"]))}` : "";
    const limit = r["max_uses"] ? `/${str(r["max_uses"])}` : "";
    return `${kind} ${value} · ${tr("استُخدم", "Used")} ${str(r["uses_count"])}${limit}${r["batch"] ? ` · ${str(r["batch"])}` : ""}${r["ends_at"] ? ` · ${tr("ينتهي", "Ends")} ${when(str(r["ends_at"]))}` : ""}`;
  };
  return (
    <div className="grid gap-5">
      <Crud table="at_point_codes" title={l("الأكواد والقسائم", "Codes & vouchers")} fields={fields} rows={asRows(data.codes)} action={action} prepare={prepare}
        titleOf={(r) => str(r["code"])} metaOf={describe}
        toolbar={
          data.codes.length ? (
            <>
              <button onClick={() => void copy()} className={outline}><Copy className="size-4" /> {copied ? tr("تم النسخ", "Copied") : tr("نسخ الأكواد النشطة", "Copy active codes")}</button>
              <button onClick={exportCsv} className={outline}><Download className="size-4" /> {tr("تصدير CSV", "Export CSV")}</button>
            </>
          ) : null
        } />
      <section className={glass}>
        <h2 className="text-lg font-bold">{tr("من استخدم الأكواد", "Who used the codes")}</h2>
        <div className="mt-4 space-y-2">
          {data.codeUses.length === 0 ? <Empty>{tr("لم يُستخدم أي كود بعد.", "No code has been used yet.")}</Empty> : null}
          {data.codeUses.map((u) => (
            <div key={u.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/[0.06] bg-[#0b1020] p-3 text-sm">
              <span><bdi className="font-mono">{u.code}</bdi> · {nameOf(u.user_id)}</span>
              <span className="text-slate-300">{u.points_granted > 0 ? `+${num(u.points_granted)}` : `${tr("خصم", "Discount")} ${num(u.discount_points)}`} · {when(u.created_at)}</span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

function OffersTab({ data, action }: Shared) {
  const { tr } = usePrefs();
  const when = useWhen();
  const fields: Field[] = [
    { key: "title_ar", label: l("اسم العرض بالعربية", "Offer name in Arabic"), type: "text", required: true },
    { key: "title_en", label: l("اسم العرض بالإنجليزية", "Offer name in English"), type: "text" },
    { key: "discount_type", label: l("نوع الخصم", "Discount type"), type: "select", required: true, options: [...discountTypes] },
    { key: "discount_value", label: l("قيمة الخصم", "Discount value"), type: "number", required: true },
    { key: "description_ar", label: l("الوصف وشروط الاستفادة بالعربية", "Description & conditions in Arabic"), type: "textarea" },
    { key: "description_en", label: l("الوصف وشروط الاستفادة بالإنجليزية", "Description & conditions in English"), type: "textarea" },
    { key: "image_url", label: l("رابط صورة العرض", "Offer image link"), type: "url" },
    { key: "starts_at", label: l("تاريخ البداية", "Start date"), type: "datetime" },
    { key: "ends_at", label: l("تاريخ النهاية", "End date"), type: "datetime" },
    { key: "max_uses", label: l("الحد الأقصى للاستخدام (فارغ = بلا حد)", "Maximum uses (empty = no limit)"), type: "number" },
    { key: "service_ids", label: l("الخدمات المشمولة (بلا اختيار = كل الخدمات)", "Services covered (none = all services)"), type: "multi", options: data.services.map((s) => [s.id, l(s.title_ar, s.title_en ?? s.title_ar)] as const) },
    { key: "stackable", label: l("يمكن جمعه مع أكواد الخصم", "Can be combined with discount codes"), type: "bool", on: false },
    active,
  ];
  return (
    <Crud table="at_point_offers" title={l("العروض والخصومات على الخدمات بالنقاط", "Offers & discounts on points services")} fields={fields} rows={asRows(data.offers)} action={action}
      prepare={(v) => (v["discount_type"] === "percent" && Number(v["discount_value"]) > 100 ? l("نسبة الخصم لا تتجاوز 100.", "A percentage cannot be over 100.") : [v])}
      titleOf={(r) => str(r["title_ar"])}
      metaOf={(r) => `${r["discount_type"] === "percent" ? `${str(r["discount_value"])}%` : `-${str(r["discount_value"])}`} · ${tr("استُخدم", "Used")} ${str(r["uses_count"])}${r["max_uses"] ? `/${str(r["max_uses"])}` : ""}${r["ends_at"] ? ` · ${tr("ينتهي", "Ends")} ${when(str(r["ends_at"]))}` : ""}`} />
  );
}

function TxList({ data, nameOf, userId, showUser }: { data: Data; nameOf: Shared["nameOf"]; userId?: string; showUser: boolean }) {
  const { tr, pick } = usePrefs();
  const when = useWhen();
  const [source, setSource] = useState("");
  const [query, setQuery] = useState("");
  const sources = [...new Set(data.transactions.map((t) => t.source))];
  const needle = query.trim().toLowerCase();
  const list = data.transactions.filter(
    (t) => (!userId || t.user_id === userId) && (!source || t.source === source) && (!needle || nameOf(t.user_id).toLowerCase().includes(needle) || String(t.tx_number) === needle),
  );
  return (
    <>
      {showUser ? (
        <div className="mt-4 grid gap-2 sm:grid-cols-[minmax(0,1fr)_14rem]">
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={tr("ابحث باسم العميل أو رقم العملية", "Search by customer name or transaction number")} aria-label={tr("بحث في السجل", "Search the log")} className={input} />
          <select value={source} onChange={(e) => setSource(e.target.value)} aria-label={tr("مصدر العملية", "Source")} className={input}>
            <option value="">{tr("كل المصادر", "All sources")}</option>
            {sources.map((s) => (
              <option key={s} value={s}>{pick(sourceLabel(s))}</option>
            ))}
          </select>
        </div>
      ) : null}
      <div className="mt-4 space-y-2">
        {list.length === 0 ? <Empty>{tr("لا توجد عمليات.", "No transactions.")}</Empty> : null}
        {list.map((t) => (
          <div key={t.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-xl border border-white/[0.06] bg-[#0b1020] p-3">
            <div className="min-w-0">
              <h3 className="truncate text-sm font-bold">
                #{t.tx_number} · {showUser ? `${nameOf(t.user_id)} · ` : ""}{pick(sourceLabel(t.source))}
              </h3>
              <p className="mt-1 text-xs text-slate-400">
                {t.reason ? `${t.reason} · ` : ""}{when(t.created_at)} · {tr("الرصيد بعدها", "Balance after")}: {num(t.balance_after)}
                {t.admin_id ? ` · ${tr("المسؤول", "Admin")}: ${nameOf(t.admin_id)}` : ""}
              </p>
            </div>
            <span dir="ltr" className={`text-base font-extrabold ${t.points > 0 ? "text-emerald-300" : "text-red-300"}`}>{t.points > 0 ? "+" : ""}{num(t.points)}</span>
          </div>
        ))}
      </div>
    </>
  );
}

function WalletsTab({ data, action, nameOf, clients }: Shared & { clients: ClientProfile[] }) {
  const { tr } = usePrefs();
  const [query, setQuery] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);
  const [points, setPoints] = useState("");
  const [reason, setReason] = useState("");
  const [freezeReason, setFreezeReason] = useState("");
  const wallets = new Map(data.wallets.map((w) => [w.user_id, w]));
  const needle = query.trim().toLowerCase();
  const list = clients.filter((c) => !needle || c.full_name.toLowerCase().includes(needle) || (c.phone ?? "").includes(needle));
  const open = openId ? clients.find((c) => c.id === openId) : undefined;
  const wallet = (openId && wallets.get(openId)) || EMPTY_WALLET;

  const adjust = (sign: 1 | -1) => (event: FormEvent) => {
    event.preventDefault();
    const amount = Math.floor(Number(points));
    if (!openId || !(amount > 0)) return;
    void action.run(async () => {
      await adjustWallet(openId, sign * amount, reason);
      setPoints("");
      setReason("");
    }, sign > 0 ? { ar: "تمت إضافة النقاط.", en: "Points added." } : { ar: "تم خصم النقاط.", en: "Points deducted." });
  };
  const toggleFreeze = () => {
    if (!openId) return;
    void action.run(() => freezeWallet(openId, !wallet.is_frozen, freezeReason).then(() => setFreezeReason("")), wallet.is_frozen ? { ar: "تم فك تجميد المحفظة.", en: "Wallet unfrozen." } : { ar: "تم تجميد المحفظة.", en: "Wallet frozen." });
  };

  return (
    <div className="grid gap-5 xl:grid-cols-[minmax(0,22rem)_minmax(0,1fr)]">
      <section className={glass}>
        <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={tr("ابحث عن عميل بالاسم أو الهاتف", "Search a customer by name or phone")} aria-label={tr("بحث عن عميل", "Search customers")} className={input} />
        <div className="mt-4 max-h-[70vh] space-y-2 overflow-y-auto">
          {list.length === 0 ? <Empty>{tr("لا يوجد عملاء.", "No customers.")}</Empty> : null}
          {list.map((c) => {
            const w = wallets.get(c.id);
            return (
              <button key={c.id} onClick={() => (action.clear(), setOpenId(c.id))} className={`grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-xl border p-3 text-start ${openId === c.id ? "border-[#00E5FF]/40 bg-[#00E5FF]/10" : "border-white/[0.06] bg-[#0b1020]"}`}>
                <span className="min-w-0 truncate text-sm">{c.full_name}</span>
                <span className="flex items-center gap-2 text-sm font-bold text-[#7df1ff]">{w?.is_frozen ? <Lock className="size-3.5 text-amber-300" /> : null}{num(w?.balance ?? 0)}</span>
              </button>
            );
          })}
        </div>
      </section>
      <section className={glass}>
        {!open ? (
          <Empty>{tr("اختر عميلًا لعرض محفظته.", "Choose a customer to see their wallet.")}</Empty>
        ) : (
          <>
            <h2 className="text-lg font-bold">{open.full_name}</h2>
            <dl className="mt-4 grid grid-cols-3 gap-3">
              {([[tr("الرصيد", "Balance"), wallet.balance], [tr("المكتسب", "Earned"), wallet.earned_total], [tr("المستخدم", "Used"), wallet.spent_total]] as const).map(([label, value]) => (
                <div key={label} className="rounded-xl border border-white/[0.06] bg-[#0b1020] p-3">
                  <dt className="text-xs text-slate-400">{label}</dt>
                  <dd className="mt-1 text-xl font-extrabold">{num(value)}</dd>
                </div>
              ))}
            </dl>
            <form onSubmit={adjust(1)} className="mt-4 grid gap-2 sm:grid-cols-[8rem_minmax(0,1fr)_auto_auto]">
              <input type="number" min="1" step="1" required value={points} onChange={(e) => setPoints(e.target.value)} placeholder={tr("النقاط", "Points")} aria-label={tr("عدد النقاط", "Points amount")} className={input} />
              <input required minLength={3} value={reason} onChange={(e) => setReason(e.target.value)} placeholder={tr("سبب العملية (يظهر في السجل)", "Reason (shown in the log)")} aria-label={tr("سبب العملية", "Reason")} className={input} />
              <button disabled={action.busy} className={primary}>{tr("إضافة نقاط", "Add points")}</button>
              <button type="button" disabled={action.busy || reason.trim().length < 3 || !(Number(points) > 0)} onClick={adjust(-1)} className={`${outline} text-red-200 disabled:opacity-50`}>{tr("خصم نقاط", "Deduct points")}</button>
            </form>
            <div className="mt-3 grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto]">
              {wallet.is_frozen ? (
                <p className="flex items-center gap-2 text-sm text-amber-200"><Lock className="size-4" /> {tr("المحفظة مجمّدة", "Wallet frozen")}: {wallet.frozen_reason}</p>
              ) : (
                <input value={freezeReason} onChange={(e) => setFreezeReason(e.target.value)} placeholder={tr("سبب التجميد", "Reason for freezing")} aria-label={tr("سبب التجميد", "Reason for freezing")} className={input} />
              )}
              <button disabled={action.busy || (!wallet.is_frozen && freezeReason.trim().length < 3)} onClick={toggleFreeze} className={`${outline} disabled:opacity-50`}>
                <Lock className="size-4" /> {wallet.is_frozen ? tr("فك التجميد", "Unfreeze") : tr("تجميد الرصيد", "Freeze balance")}
              </button>
            </div>
            <h3 className="mt-6 text-sm font-bold">{tr("سجل معاملات العميل", "Customer's transactions")}</h3>
            <TxList data={data} nameOf={nameOf} userId={open.id} showUser={false} />
          </>
        )}
      </section>
    </div>
  );
}

function LogTab({ data, nameOf }: Shared) {
  const { tr } = usePrefs();
  return (
    <section className={glass}>
      <h2 className="text-lg font-bold">{tr("سجل العمليات", "Transactions log")}</h2>
      <TxList data={data} nameOf={nameOf} showUser />
    </section>
  );
}
