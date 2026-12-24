import { useQueryClient } from "@tanstack/react-query";
import { ArrowDown, ArrowUp, GripVertical, Pencil, Plus, Sparkles, Star, Trash2 } from "lucide-react";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { deleteContentRow, loadContentRows, saveContentRow, type ContentRow } from "@/lib/admin-data";
import type { ClientProfile } from "@/lib/portal-data";
import { usePrefs, type L } from "@/lib/preferences";
import { moved, savePackageOrder } from "@/lib/pricing";
import { loadPackageOrders, type PackageOrderRow } from "@/lib/referrals";
import { AdminAddons, AdminOffers, PriceLog } from "./admin-pricing";
import { area, card, FormStatus, input, primary, useSave } from "./portal-sections";
import { chip, Empty, num, Tabs, useWhen } from "./points-shared";

type FieldType = "text" | "textarea" | "number" | "int" | "bool" | "lines" | "url" | "select";
type Field = { key: string; label: L; type: FieldType; required?: boolean; on?: boolean; options?: (readonly [string, L])[]; hint?: L };
type Draft = Record<string, string | boolean>;
const l = (ar: string, en: string): L => ({ ar, en });

const PAY_MODES = [
  ["cash", l("بالنقود فقط", "Money only")],
  ["points", l("بالنقاط فقط", "Points only")],
  ["both", l("بالنقود أو بالنقاط", "Money or points")],
] as const;

export const PACKAGE_FIELDS: Field[] = [
  { key: "name", label: l("اسم الباقة", "Package name"), type: "text", required: true },
  { key: "name_en", label: l("اسم الباقة بالإنجليزية", "Package name in English"), type: "text" },
  { key: "tagline_ar", label: l("العنوان القصير (مثل: الأقل تكلفة)", "Short label in Arabic"), type: "text" },
  { key: "tagline_en", label: l("العنوان القصير بالإنجليزية", "Short label in English"), type: "text" },
  { key: "badge_ar", label: l("شارة الباقة (مثل: الأكثر طلبًا / الأفضل قيمة)", "Package badge in Arabic"), type: "text" },
  { key: "badge_en", label: l("شارة الباقة بالإنجليزية", "Package badge in English"), type: "text" },
  { key: "description_ar", label: l("الوصف بالعربية", "Description in Arabic"), type: "textarea" },
  { key: "description_en", label: l("الوصف بالإنجليزية", "Description in English"), type: "textarea" },
  { key: "image_url", label: l("رابط صورة الباقة", "Package image link"), type: "url" },
  { key: "price", label: l("السعر الأصلي المعتمد (اتركه فارغًا: حسب عرض السعر)", "Approved regular price (empty: by quote)"), type: "number", hint: l("هذا هو السعر الذي يظهر مشطوبًا أثناء العروض ويرجع تلقائيًا بعد انتهائها. سعر العرض يُحدد من تبويب «العروض والعداد».", "This is the price shown struck through during offers and restored when they end. The offer price is set under Offers and countdown.") },
  { key: "currency", label: l("العملة", "Currency"), type: "text", required: true },
  { key: "discount_percent", label: l("خصم دائم على الباقة (%) — غير العروض المحددة المدة", "Standing package discount (%), separate from timed offers"), type: "int" },
  { key: "points_price", label: l("السعر بالنقاط", "Price in points"), type: "int" },
  { key: "payment_mode", label: l("طريقة الشراء المتاحة", "How it can be bought"), type: "select", options: [...PAY_MODES], required: true },
  { key: "pages_count", label: l("عدد الصفحات (حتى)", "Number of pages (up to)"), type: "int" },
  { key: "revision_rounds", label: l("عدد جولات التعديل", "Revision rounds"), type: "int" },
  { key: "delivery_days", label: l("مدة التنفيذ: من (أيام عمل)", "Delivery: from (working days)"), type: "int" },
  { key: "delivery_days_max", label: l("مدة التنفيذ: إلى (أيام عمل)", "Delivery: to (working days)"), type: "int" },
  { key: "support_days", label: l("مدة الدعم الفني (أيام)", "Technical support (days)"), type: "int" },
  { key: "cta_ar", label: l("نص زر الشراء (اختياري)", "Buy button text in Arabic (optional)"), type: "text" },
  { key: "cta_en", label: l("نص زر الشراء بالإنجليزية", "Buy button text in English"), type: "text" },
  { key: "referral_bonus_points", label: l("مكافأة إحالة خاصة عند شراء هذه الباقة (نقاط)", "Special referral bonus when this package is bought (points)"), type: "int", hint: l("تُمنح لصاحب الدعوة عند أول شراء للعميل المدعو. اتركها فارغة لاستخدام القيمة العامة.", "Given to the inviter on the invited customer's first purchase. Leave empty to use the general value.") },
  { key: "not_included", label: l("غير مشمول في السعر بالعربية (كل بند في سطر)", "Not included in the price, Arabic (one per line)"), type: "lines" },
  { key: "not_included_en", label: l("غير مشمول في السعر بالإنجليزية (بنفس الترتيب)", "Not included in the price, English (same order)"), type: "lines" },
  { key: "price_from", label: l("السعر «يبدأ من» ويُحدد نهائيًا حسب نطاق المشروع", "The price is a starting price, fixed by the project scope"), type: "bool", on: false },
  { key: "includes_hosting", label: l("تشمل الاستضافة", "Hosting included"), type: "bool", on: false },
  { key: "includes_domain", label: l("تشمل الدومين", "Domain included"), type: "bool", on: false },
  { key: "is_featured", label: l("باقة مميزة تظهر بارزة في واجهة الموقع", "Featured package highlighted on the site"), type: "bool", on: false },
  { key: "is_published", label: l("الباقة مفعّلة وتظهر للعملاء", "Package is active and shown to customers"), type: "bool" },
];

export type Feature = { ar: string; en: string; key: boolean };
/** The feature rows of a stored package: Arabic and English text matched line by line, plus the highlight flag. */
export function featuresOf(row: ContentRow | null): Feature[] {
  const list = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
  const en = list(row?.["features_en"]);
  const marks = list(row?.["features_key"]);
  return list(row?.["features"]).map((ar, i) => ({ ar: String(ar ?? ""), en: typeof en[i] === "string" ? (en[i] as string) : "", key: marks[i] === true }));
}
/** The three stored lists for the feature rows; rows without Arabic text are dropped. */
export function featureColumns(features: Feature[]): { features: string[]; features_en: string[]; features_key: boolean[] } {
  const kept = features.map((f) => ({ ...f, ar: f.ar.trim(), en: f.en.trim() })).filter((f) => f.ar);
  return { features: kept.map((f) => f.ar), features_en: kept.map((f) => f.en || f.ar), features_key: kept.map((f) => f.key) };
}

function toDraft(row: ContentRow | null): Draft {
  const draft: Draft = {};
  for (const f of PACKAGE_FIELDS) {
    const value = row?.[f.key];
    if (f.type === "bool") draft[f.key] = row ? value === true : f.on !== false;
    else if (f.type === "lines") draft[f.key] = Array.isArray(value) ? value.map(String).join("\n") : "";
    else draft[f.key] = value === null || value === undefined ? (f.key === "currency" ? "EGP" : f.key === "payment_mode" ? "cash" : "") : String(value);
  }
  return draft;
}

/** The stored values for a filled package form, or the reason it cannot be saved. */
export function packageValues(draft: Draft): { values: Record<string, unknown> } | { problem: L } {
  const values: Record<string, unknown> = {};
  for (const f of PACKAGE_FIELDS) {
    const raw = draft[f.key];
    const text = typeof raw === "string" ? raw.trim() : "";
    if (f.type === "bool") values[f.key] = raw === true;
    else if (f.type === "lines") values[f.key] = text.split("\n").map((x) => x.trim()).filter(Boolean);
    else if (f.type === "number" || f.type === "int") {
      const n = Number(text);
      values[f.key] = text === "" || !Number.isFinite(n) || n < 0 ? null : f.type === "int" ? Math.floor(n) : n;
    } else values[f.key] = text || null;
  }
  values["discount_percent"] = Math.min(Number(values["discount_percent"] ?? 0), 100);
  const from = values["delivery_days"];
  const to = values["delivery_days_max"];
  if (typeof to === "number" && (typeof from !== "number" || to <= from)) values["delivery_days_max"] = null;
  if (!values["points_price"]) values["points_price"] = null;
  if (values["payment_mode"] !== "cash" && values["points_price"] === null)
    return { problem: l("حدّد سعر الباقة بالنقاط أولًا لتسمح بشرائها بالنقاط.", "Set the price in points before allowing it to be bought with points.") };
  return { values };
}

export function AdminPackages({ clients }: { clients: ClientProfile[] }) {
  const { tr, pick } = usePrefs();
  const when = useWhen();
  const queryClient = useQueryClient();
  const [rows, setRows] = useState<ContentRow[] | null>(null);
  const [orders, setOrders] = useState<PackageOrderRow[]>([]);
  const [failed, setFailed] = useState(false);
  const [editing, setEditing] = useState<ContentRow | "new" | null>(null);
  const [draft, setDraft] = useState<Draft>({});
  const [problem, setProblem] = useState<L | null>(null);
  const [feats, setFeats] = useState<Feature[]>([]);
  const [tab, setTab] = useState<"packages" | "offers" | "addons" | "orders" | "log">("packages");
  const [drag, setDrag] = useState<number | null>(null);
  const refreshSite = useCallback(() => {
    void queryClient.invalidateQueries({ queryKey: ["pricing_public"] });
    void queryClient.invalidateQueries({ queryKey: ["package_addons"] });
  }, [queryClient]);

  const reload = useCallback(() => {
    setFailed(false);
    Promise.all([loadContentRows("packages"), loadPackageOrders()])
      .then(([p, o]) => {
        setRows([...p].sort((a, b) => Number(a["sort_order"] ?? 0) - Number(b["sort_order"] ?? 0)));
        setOrders(o);
      })
      .catch((cause: unknown) => {
        console.error("[admin packages] load failed", cause);
        setFailed(true);
      });
    void queryClient.invalidateQueries({ queryKey: ["packages"] });
  }, [queryClient]);
  useEffect(reload, [reload]);
  const save = useSave(reload);
  const nameOf = (id: string) => clients.find((c) => c.id === id)?.full_name ?? id.slice(0, 8);

  const start = (row: ContentRow | "new") => {
    setProblem(null);
    setEditing(row);
    setDraft(toDraft(row === "new" ? null : row));
    setFeats(featuresOf(row === "new" ? null : row));
  };
  const reorder = (from: number, to: number) => {
    if (!rows) return;
    const next = moved(rows, from, to);
    if (next === rows) return;
    setRows(next);
    void save.run(() => savePackageOrder(next.map((r) => r.id)), tr("تم حفظ ترتيب الباقات.", "Package order saved."));
  };
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!editing) return;
    const result = packageValues(draft);
    if ("problem" in result) return setProblem(result.problem);
    setProblem(null);
    const ok = await save.run(() => saveContentRow("packages", editing === "new" ? null : editing.id, {
      ...result.values,
      ...featureColumns(feats),
      ...(editing === "new" ? { sort_order: (rows ?? []).reduce((m, r) => Math.max(m, Number(r["sort_order"] ?? 0)), 0) + 1 } : {}),
    }), tr("تم حفظ الباقة.", "Package saved."));
    if (ok) setEditing(null);
  };

  return (
    <div className="mx-auto grid max-w-[1500px] gap-5">
      <Tabs
        tabs={[
          ["packages", l("الباقات والأسعار", "Packages and prices")],
          ["offers", l("العروض والعداد", "Offers and countdown")],
          ["addons", l("الخدمات الإضافية", "Add-on services")],
          ["orders", l("طلبات الباقات", "Package orders"), orders.length],
          ["log", l("سجل الأسعار", "Price log")],
        ]}
        active={tab}
        onChange={setTab}
      />
      {tab === "offers" ? <AdminOffers packages={rows ?? []} onChanged={refreshSite} /> : null}
      {tab === "addons" ? <AdminAddons onChanged={refreshSite} /> : null}
      {tab === "log" ? <PriceLog clients={clients} /> : null}
      {tab === "packages" ? (
      <section className={card}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold">
              {tr("إدارة الأسعار والعروض", "Pricing & Promotions Manager")}
              {rows ? <span className="ms-2 text-sm font-normal text-slate-500">({rows.length})</span> : null}
            </h2>
            <p className="mt-1 text-sm text-slate-400">
              {tr("باقات خدمات تصميم المواقع التي يختار منها العميل. باقات شحن النقاط تُدار من قسم AT_POINT.", "The website design packages customers choose from. Points top-up packages are managed in the AT_POINT section.")}
            </p>
          </div>
          <button onClick={() => start("new")} className={primary}>
            <Plus className="size-4" /> {tr("باقة جديدة", "New package")}
          </button>
        </div>
        <div className="mt-3 grid gap-2">
          <FormStatus error={save.error} done={editing ? null : save.done} />
          {problem ? <p role="alert" className="rounded-xl border border-red-400/20 bg-red-400/5 p-3 text-sm text-red-200">{pick(problem)}</p> : null}
        </div>

        {editing ? (
          <form onSubmit={(e) => void submit(e)} className="mt-4 grid gap-3 rounded-xl border border-white/[0.06] bg-[#0d1120] p-4 sm:grid-cols-2">
            {PACKAGE_FIELDS.map((f) => {
              const value = draft[f.key];
              const set = (next: string | boolean) => setDraft((d) => ({ ...d, [f.key]: next }));
              if (f.type === "bool")
                return (
                  <label key={f.key} className="flex items-center gap-3 text-sm">
                    <input type="checkbox" checked={value === true} onChange={(e) => set(e.target.checked)} className="size-4" />
                    {pick(f.label)}
                  </label>
                );
              const wide = f.type === "textarea" || f.type === "lines" || f.type === "url" || f.hint !== undefined;
              return (
                <label key={f.key} className={`grid gap-2 text-sm ${wide ? "sm:col-span-2" : ""}`}>
                  {pick(f.label)}
                  {f.type === "textarea" || f.type === "lines" ? (
                    <textarea rows={f.type === "lines" ? 7 : 3} value={String(value ?? "")} onChange={(e) => set(e.target.value)} className={area} />
                  ) : f.type === "select" ? (
                    <select value={String(value ?? "")} onChange={(e) => set(e.target.value)} className={input}>
                      {(f.options ?? []).map(([key, label]) => (
                        <option key={key} value={key}>{pick(label)}</option>
                      ))}
                    </select>
                  ) : (
                    <input
                      type={f.type === "number" || f.type === "int" ? "number" : f.type === "url" ? "url" : "text"}
                      {...(f.type === "number" ? { min: "0", step: "any" } : f.type === "int" ? { min: "0", step: "1", ...(f.key === "discount_percent" ? { max: "100" } : {}) } : {})}
                      {...(f.type === "url" ? { dir: "ltr" } : {})}
                      required={f.required === true}
                      value={String(value ?? "")}
                      onChange={(e) => set(e.target.value)}
                      className={input}
                    />
                  )}
                  {f.hint ? <span className="text-xs text-slate-500">{pick(f.hint)}</span> : null}
                </label>
              );
            })}
            <FeatureEditor features={feats} onChange={setFeats} />
            <div className="flex flex-wrap gap-3 sm:col-span-2">
              <button type="submit" disabled={save.saving} className={primary}>
                {save.saving ? tr("جارٍ الحفظ...", "Saving...") : tr("حفظ الباقة", "Save package")}
              </button>
              <button type="button" onClick={() => setEditing(null)} className="h-11 rounded-xl border border-white/10 px-4 text-sm">
                {tr("إلغاء", "Cancel")}
              </button>
            </div>
          </form>
        ) : null}

        <div className="mt-4 space-y-3">
          {failed ? (
            <Empty>{tr("تعذّر تحميل الباقات.", "Could not load the packages.")}</Empty>
          ) : rows === null ? (
            <Empty>{tr("جارٍ التحميل...", "Loading...")}</Empty>
          ) : rows.length === 0 ? (
            <Empty>{tr("لا توجد باقات بعد. اضغط «باقة جديدة» للبدء.", "No packages yet. Press New package to start.")}</Empty>
          ) : (
            rows.map((row, index) => {
              const mode = PAY_MODES.find(([k]) => k === row["payment_mode"])?.[1];
              return (
                <div
                  key={row.id}
                  draggable
                  onDragStart={() => setDrag(index)}
                  onDragEnd={() => setDrag(null)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => {
                    if (drag !== null) reorder(drag, index);
                    setDrag(null);
                  }}
                  className={`grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3 rounded-xl border bg-[#0d1120] p-4 sm:grid-cols-[auto_minmax(0,1fr)_auto] ${drag === index ? "border-[#64d9ff]/50 opacity-60" : "border-white/[0.06]"}`}
                >
                  <div className="flex shrink-0 flex-col items-center gap-1 text-slate-500">
                    <button aria-label={tr("تحريك لأعلى", "Move up")} disabled={save.saving || index === 0} onClick={() => reorder(index, index - 1)} className="rounded-md p-1 hover:bg-white/[0.06] disabled:opacity-30"><ArrowUp className="size-3.5" /></button>
                    <GripVertical className="size-4 cursor-grab" aria-hidden="true" />
                    <button aria-label={tr("تحريك لأسفل", "Move down")} disabled={save.saving || index === rows.length - 1} onClick={() => reorder(index, index + 1)} className="rounded-md p-1 hover:bg-white/[0.06] disabled:opacity-30"><ArrowDown className="size-3.5" /></button>
                  </div>
                  <div className="min-w-0">
                    <h3 className="flex items-center gap-2 truncate text-sm font-bold">
                      {row["is_featured"] === true ? <Star className="size-4 shrink-0 text-amber-300" aria-label={tr("مميزة", "Featured")} /> : null}
                      <span className="truncate" dir="auto">{String(row["name"] ?? "")}</span>
                    </h3>
                    <p className="mt-1 text-xs text-slate-400">
                      {[
                        row["price"] ? `${num(Number(row["price"]))} ${String(row["currency"] ?? "")}` : tr("حسب عرض السعر", "By quote"),
                        row["points_price"] ? `${num(Number(row["points_price"]))} ${tr("نقطة", "pts")}` : null,
                        mode ? pick(mode) : null,
                        Number(row["discount_percent"]) > 0 ? tr(`خصم ${String(row["discount_percent"])}%`, `${String(row["discount_percent"])}% off`) : null,
                      ].filter(Boolean).join(" · ")}
                    </p>
                    {row["is_published"] === false ? <span className={`${chip} mt-2 inline-block bg-white/[0.06] text-slate-300`}>{tr("متوقفة", "Off")}</span> : null}
                  </div>
                  <div className="col-span-2 flex shrink-0 gap-2 sm:col-span-1">
                    <button onClick={() => start(row)} className="inline-flex h-9 items-center gap-2 rounded-lg border border-white/10 px-3 text-xs">
                      <Pencil className="size-3.5" /> {tr("تعديل", "Edit")}
                    </button>
                    <button
                      disabled={save.saving}
                      onClick={() => {
                        if (window.confirm(tr("حذف هذه الباقة نهائيًا؟", "Delete this package permanently?")))
                          void save.run(() => deleteContentRow("packages", row.id), tr("تم الحذف.", "Deleted."));
                      }}
                      className="inline-flex h-9 items-center gap-2 rounded-lg border border-red-400/30 px-3 text-xs text-red-200 disabled:opacity-60"
                    >
                      <Trash2 className="size-3.5" /> {tr("حذف", "Delete")}
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
        {rows && rows.length > 1 ? <p className="mt-3 text-xs text-slate-500">{tr("اسحب الباقة أو استخدم الأسهم لتغيير ترتيب ظهورها في الموقع.", "Drag a package or use the arrows to change the order it appears in on the site.")}</p> : null}
      </section>
      ) : null}

      {tab === "orders" ? (
      <section className={card}>
        <h2 className="text-lg font-bold">{tr("طلبات الباقات", "Package orders")} <span className="text-sm font-normal text-slate-500">({orders.length})</span></h2>
        <p className="mt-1 text-sm text-slate-400">{tr("كل طلب باقة يفتح طلب مشروع في «إدارة الطلبات». رفض الطلب المدفوع بالنقاط يعيد النقاط للعميل تلقائيًا.", "Every package order opens a project request under Requests. Rejecting a request paid with points returns the points automatically.")}</p>
        <div className="mt-4 space-y-2">
          {orders.length === 0 ? <Empty>{tr("لا توجد طلبات باقات بعد.", "No package orders yet.")}</Empty> : null}
          {orders.map((o) => (
            <div key={o.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-xl border border-white/[0.06] bg-[#0d1120] p-3 text-sm">
              <div className="min-w-0">
                <p className="truncate font-bold" dir="auto">#{o.order_number} · {o.package_name}</p>
                <p className="mt-1 truncate text-xs text-slate-400">{nameOf(o.user_id)} · {when(o.created_at)}</p>
              </div>
              <span className={`${chip} shrink-0 ${o.refunded ? "bg-amber-400/10 text-amber-200" : "bg-[#64d9ff]/10 text-[#86e2ff]"}`}>
                {o.pay_method === "points"
                  ? `${num(o.points_paid)} ${tr("نقطة", "pts")}${o.refunded ? ` · ${tr("أُعيدت", "refunded")}` : ""}`
                  : o.price !== null ? `${num(o.price)} ${o.currency ?? ""}` : tr("نقدًا: حسب عرض السعر", "Money: by quote")}
              </span>
            </div>
          ))}
        </div>
      </section>
      ) : null}
    </div>
  );
}

function FeatureEditor({ features, onChange }: { features: Feature[]; onChange: (next: Feature[]) => void }) {
  const { tr } = usePrefs();
  const edit = (i: number, patch: Partial<Feature>) => onChange(features.map((f, n) => (n === i ? { ...f, ...patch } : f)));
  const icon = "grid size-9 shrink-0 place-items-center rounded-lg border border-white/10 disabled:opacity-30";
  return (
    <fieldset className="grid gap-2 sm:col-span-2">
      <legend className="mb-2 text-sm font-bold">{tr("مميزات الباقة", "Package features")}</legend>
      <p className="text-xs text-slate-500">{tr("رتّب المميزات بالأسهم، وفعّل النجمة للميزة الأساسية لتظهر بعلامة مميزة.", "Order the features with the arrows, and switch on the star for a key feature so it shows with a highlight.")}</p>
      {features.map((f, i) => (
        <div key={i} className="grid gap-2 rounded-lg border border-white/[0.06] p-2 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]">
          <input aria-label={tr(`الميزة ${i + 1} بالعربية`, `Feature ${i + 1} in Arabic`)} placeholder={tr("الميزة بالعربية", "Feature in Arabic")} value={f.ar} onChange={(e) => edit(i, { ar: e.target.value })} className={input} />
          <input aria-label={tr(`الميزة ${i + 1} بالإنجليزية`, `Feature ${i + 1} in English`)} placeholder={tr("الميزة بالإنجليزية", "Feature in English")} value={f.en} onChange={(e) => edit(i, { en: e.target.value })} className={input} dir="ltr" />
          <div className="flex gap-1.5">
            <button type="button" aria-pressed={f.key} aria-label={tr("ميزة أساسية", "Key feature")} onClick={() => edit(i, { key: !f.key })} className={`${icon} ${f.key ? "border-[#64d9ff]/50 bg-[#64d9ff]/10 text-[#86e2ff]" : "text-slate-400"}`}><Sparkles className="size-4" /></button>
            <button type="button" aria-label={tr("تحريك لأعلى", "Move up")} disabled={i === 0} onClick={() => onChange(moved(features, i, i - 1))} className={icon}><ArrowUp className="size-4" /></button>
            <button type="button" aria-label={tr("تحريك لأسفل", "Move down")} disabled={i === features.length - 1} onClick={() => onChange(moved(features, i, i + 1))} className={icon}><ArrowDown className="size-4" /></button>
            <button type="button" aria-label={tr("حذف الميزة", "Delete feature")} onClick={() => onChange(features.filter((_, n) => n !== i))} className={`${icon} border-red-400/30 text-red-200`}><Trash2 className="size-4" /></button>
          </div>
        </div>
      ))}
      <button type="button" onClick={() => onChange([...features, { ar: "", en: "", key: false }])} className="inline-flex h-10 w-fit items-center gap-2 rounded-xl border border-white/10 px-4 text-sm">
        <Plus className="size-4" /> {tr("إضافة ميزة", "Add feature")}
      </button>
    </fieldset>
  );
}
