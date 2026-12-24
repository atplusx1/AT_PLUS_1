// Admin: limited-time offers with their countdown, add-on services and the price change log.
import { ArrowDown, ArrowUp, Pencil, Plus, Power, Trash2 } from "lucide-react";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import type { ContentRow } from "@/lib/admin-data";
import type { ClientProfile } from "@/lib/portal-data";
import { usePrefs, type L } from "@/lib/preferences";
import {
  ACCENTS,
  cairoToIso,
  COUNTDOWN_MODES,
  deleteAddon,
  deletePromotion,
  isoToCairo,
  loadAddonRows,
  loadPriceLog,
  loadPromotions,
  PROMO_STATUS,
  promoStatus,
  saveAddon,
  savePromotion,
  setPromotionActive,
  type Accent,
  type AddonRow,
  type CountdownMode,
  type PriceLogRow,
  type PromoStatus,
  type PromotionRow,
} from "@/lib/pricing";
import { area, card, FormStatus, input, outline, primary, useSave } from "./portal-sections";
import { chip, Empty, num } from "./points-shared";

const l = (ar: string, en: string): L => ({ ar, en });
const small = "inline-flex h-9 items-center gap-2 rounded-lg border border-white/10 px-3 text-xs disabled:opacity-50";
const danger = "inline-flex h-9 items-center gap-2 rounded-lg border border-red-400/30 px-3 text-xs text-red-200 disabled:opacity-60";
const box = "rounded-xl border border-white/[0.06] bg-[#0d1120] p-4";

const ACCENT_NAMES: Record<Accent, L> = {
  violet: l("بنفسجي وسماوي (هوية AT_PLUS_1)", "Violet and sky (AT_PLUS_1 brand)"),
  cyan: l("سماوي وأزرق", "Cyan and blue"),
  amber: l("ذهبي وأحمر", "Amber and red"),
  rose: l("وردي وبنفسجي", "Rose and purple"),
  emerald: l("أخضر وفيروزي", "Emerald and teal"),
};
const COUNTDOWN_NAMES: Record<CountdownMode, L> = {
  off: l("بدون عداد", "No countdown"),
  banner: l("عداد موحد في شريط العرض", "One shared countdown in the offer banner"),
  cards: l("عداد على كل باقة مشمولة", "A countdown on each included package"),
  both: l("في الشريط وعلى كل باقة", "In the banner and on each package"),
};
const STATUS_TONE: Record<PromoStatus, string> = {
  live: "bg-emerald-400/10 text-emerald-200",
  scheduled: "bg-[#64d9ff]/10 text-[#86e2ff]",
  ended: "bg-white/[0.06] text-slate-300",
  sold_out: "bg-amber-400/10 text-amber-200",
  off: "bg-white/[0.06] text-slate-300",
};

/** Cairo date and time as text, for a stored instant. */
const cairoText = (iso: string) => isoToCairo(iso).replace("T", " ");

type PromoDraft = {
  name: string; title_ar: string; title_en: string; description_ar: string; description_en: string; badge_ar: string; badge_en: string;
  starts: string; ends: string; is_active: boolean; show_banner: boolean; countdown: CountdownMode; accent: Accent; style: "gradient" | "outline";
  max_orders: string; prices: Record<string, string>;
};
const emptyPromo = (): PromoDraft => ({
  name: "", title_ar: "", title_en: "", description_ar: "", description_en: "", badge_ar: "", badge_en: "",
  starts: isoToCairo(new Date().toISOString()), ends: "", is_active: true, show_banner: true, countdown: "both", accent: "violet", style: "gradient",
  max_orders: "", prices: {},
});
const promoDraft = (p: PromotionRow): PromoDraft => ({
  name: p.name, title_ar: p.title_ar ?? "", title_en: p.title_en ?? "", description_ar: p.description_ar ?? "", description_en: p.description_en ?? "",
  badge_ar: p.badge_ar ?? "", badge_en: p.badge_en ?? "", starts: isoToCairo(p.starts_at), ends: p.ends_at ? isoToCairo(p.ends_at) : "",
  is_active: p.is_active, show_banner: p.show_banner, countdown: p.countdown, accent: p.accent, style: p.style,
  max_orders: p.max_orders === null ? "" : String(p.max_orders),
  prices: Object.fromEntries(p.items.map((i) => [i.package_id, String(i.promo_price)])),
});

/** The stored offer for a filled form, or the reason it cannot be saved. */
export function promoValues(
  d: PromoDraft,
  packages: { id: string; name: string; price: number | null }[],
): { values: Record<string, unknown>; items: { package_id: string; promo_price: number }[] } | { problem: L } {
  if (!d.name.trim()) return { problem: l("اكتب اسم العرض.", "Enter the offer name.") };
  const starts = cairoToIso(d.starts);
  if (!starts) return { problem: l("حدّد تاريخ بداية العرض.", "Set the offer start date.") };
  const ends = d.ends ? cairoToIso(d.ends) : null;
  if (d.ends && !ends) return { problem: l("تاريخ نهاية العرض غير صحيح.", "The offer end date is not valid.") };
  if (ends && Date.parse(ends) <= Date.parse(starts)) return { problem: l("تاريخ النهاية يجب أن يكون بعد تاريخ البداية.", "The end date must be after the start date.") };
  const max = d.max_orders.trim() === "" ? null : Math.floor(Number(d.max_orders));
  if (max !== null && (!Number.isFinite(max) || max < 1)) return { problem: l("عدد الطلبات المتاحة يجب أن يكون 1 أو أكثر.", "The number of available orders must be 1 or more.") };
  const items: { package_id: string; promo_price: number }[] = [];
  for (const pkg of packages) {
    const raw = (d.prices[pkg.id] ?? "").trim();
    if (!raw) continue;
    const promo = Number(raw);
    if (!Number.isFinite(promo) || promo <= 0) return { problem: l(`سعر العرض لباقة ${pkg.name} غير صحيح.`, `The offer price for ${pkg.name} is not valid.`) };
    if (pkg.price === null) return { problem: l(`باقة ${pkg.name} ليس لها سعر أصلي معتمد، فلا يمكن وضع خصم عليها.`, `${pkg.name} has no approved regular price, so it cannot be discounted.`) };
    if (promo >= pkg.price) return { problem: l(`سعر العرض لباقة ${pkg.name} يجب أن يكون أقل من سعرها الأصلي.`, `The offer price for ${pkg.name} must be below its regular price.`) };
    items.push({ package_id: pkg.id, promo_price: promo });
  }
  if (items.length === 0) return { problem: l("اختر باقة واحدة على الأقل واكتب سعر العرض لها.", "Choose at least one package and enter its offer price.") };
  const text = (v: string) => v.trim() || null;
  return {
    values: {
      name: d.name.trim(), title_ar: text(d.title_ar), title_en: text(d.title_en), description_ar: text(d.description_ar), description_en: text(d.description_en),
      badge_ar: text(d.badge_ar), badge_en: text(d.badge_en), starts_at: starts, ends_at: ends, is_active: d.is_active, show_banner: d.show_banner,
      countdown: d.countdown, accent: d.accent, style: d.style, max_orders: max,
    },
    items,
  };
}

export function AdminOffers({ packages, onChanged }: { packages: ContentRow[]; onChanged: () => void }) {
  const { tr, pick } = usePrefs();
  const [rows, setRows] = useState<PromotionRow[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [editing, setEditing] = useState<PromotionRow | "new" | null>(null);
  const [draft, setDraft] = useState<PromoDraft>(emptyPromo);
  const [problem, setProblem] = useState<L | null>(null);
  const reload = useCallback(() => {
    setFailed(false);
    loadPromotions()
      .then(setRows)
      .catch((cause: unknown) => {
        console.error("[admin offers] load failed", cause);
        setFailed(true);
      });
    onChanged();
  }, [onChanged]);
  useEffect(reload, [reload]);
  const save = useSave(reload);
  const list = packages.map((p) => ({ id: p.id, name: String(p["name"] ?? ""), price: p["price"] === null || p["price"] === undefined ? null : Number(p["price"]), currency: String(p["currency"] ?? "") }));
  const set = <K extends keyof PromoDraft>(key: K, value: PromoDraft[K]) => setDraft((d) => ({ ...d, [key]: value }));
  const start = (row: PromotionRow | "new") => {
    setProblem(null);
    setEditing(row);
    setDraft(row === "new" ? emptyPromo() : promoDraft(row));
  };
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!editing) return;
    const result = promoValues(draft, list);
    if ("problem" in result) return setProblem(result.problem);
    setProblem(null);
    const ok = await save.run(() => savePromotion(editing === "new" ? null : editing.id, result.values, result.items), tr("تم حفظ العرض.", "Offer saved."));
    if (ok) setEditing(null);
  };
  const now = Date.now();
  const field = (key: "name" | "title_ar" | "title_en" | "badge_ar" | "badge_en", label: string, required = false) => (
    <label className="grid gap-2 text-sm">
      {label}
      <input required={required} value={draft[key]} onChange={(e) => set(key, e.target.value)} className={input} />
    </label>
  );

  return (
    <section className={card}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold">{tr("العروض والعداد التنازلي", "Offers and countdown")}</h2>
          <p className="mt-1 text-sm text-slate-400">
            {tr("يمكن تشغيل أكثر من عرض في نفس الوقت. العرض يبدأ وينتهي تلقائيًا في موعده بتوقيت القاهرة، وبعدها يرجع السعر الأصلي.", "Several offers can run at once. An offer starts and ends by itself at its time in Cairo time, then the regular price returns.")}
          </p>
        </div>
        <button onClick={() => start("new")} className={primary}><Plus className="size-4" /> {tr("عرض جديد", "New offer")}</button>
      </div>
      <div className="mt-3 grid gap-2">
        <FormStatus error={save.error} done={editing ? null : save.done} />
        {problem ? <p role="alert" className="rounded-xl border border-red-400/20 bg-red-400/5 p-3 text-sm text-red-200">{pick(problem)}</p> : null}
      </div>

      {editing ? (
        <form onSubmit={(e) => void submit(e)} className={`${box} mt-4 grid gap-3 sm:grid-cols-2`}>
          {field("name", tr("اسم الحملة (للإدارة فقط)", "Campaign name (admin only)"), true)}
          {field("badge_ar", tr("نص شارة العرض (مثل: سعر إطلاق)", "Offer badge text in Arabic"))}
          {field("title_ar", tr("عنوان العرض بالعربية", "Offer title in Arabic"))}
          {field("title_en", tr("عنوان العرض بالإنجليزية", "Offer title in English"))}
          <label className="grid gap-2 text-sm">
            {tr("وصف العرض بالعربية", "Offer description in Arabic")}
            <textarea rows={2} value={draft.description_ar} onChange={(e) => set("description_ar", e.target.value)} className={area} />
          </label>
          <label className="grid gap-2 text-sm">
            {tr("وصف العرض بالإنجليزية", "Offer description in English")}
            <textarea rows={2} value={draft.description_en} onChange={(e) => set("description_en", e.target.value)} className={area} />
          </label>
          {field("badge_en", tr("نص شارة العرض بالإنجليزية", "Offer badge text in English"))}
          <label className="grid gap-2 text-sm">
            {tr("عدد الطلبات المتاحة بالعرض (اتركه فارغًا: بلا حد)", "Orders available at this price (empty: no limit)")}
            <input type="number" min="1" step="1" value={draft.max_orders} onChange={(e) => set("max_orders", e.target.value)} className={input} />
          </label>
          <label className="grid gap-2 text-sm">
            {tr("بداية العرض (توقيت القاهرة)", "Offer start (Cairo time)")}
            <input type="datetime-local" required value={draft.starts} onChange={(e) => set("starts", e.target.value)} className={input} dir="ltr" />
          </label>
          <label className="grid gap-2 text-sm">
            {tr("نهاية العرض (توقيت القاهرة)", "Offer end (Cairo time)")}
            <input type="datetime-local" value={draft.ends} onChange={(e) => set("ends", e.target.value)} className={input} dir="ltr" />
            <span className="text-xs text-slate-500">{tr("بدون تاريخ نهاية يستمر العرض حتى توقفه يدويًا، ولا يظهر عداد.", "Without an end date the offer runs until you switch it off, and no countdown is shown.")}</span>
          </label>
          <label className="grid gap-2 text-sm">
            {tr("العداد التنازلي", "Countdown")}
            <select value={draft.countdown} onChange={(e) => set("countdown", e.target.value as CountdownMode)} className={input}>
              {COUNTDOWN_MODES.map((m) => <option key={m} value={m}>{pick(COUNTDOWN_NAMES[m])}</option>)}
            </select>
          </label>
          <label className="grid gap-2 text-sm">
            {tr("لون العرض", "Offer colour")}
            <select value={draft.accent} onChange={(e) => set("accent", e.target.value as Accent)} className={input}>
              {ACCENTS.map((a) => <option key={a} value={a}>{pick(ACCENT_NAMES[a])}</option>)}
            </select>
          </label>
          <label className="grid gap-2 text-sm">
            {tr("شكل شريط العرض", "Banner style")}
            <select value={draft.style} onChange={(e) => set("style", e.target.value === "outline" ? "outline" : "gradient")} className={input}>
              <option value="gradient">{tr("ممتلئ باللون", "Filled with colour")}</option>
              <option value="outline">{tr("إطار ملوّن", "Coloured outline")}</option>
            </select>
          </label>
          <div className="grid content-end gap-3 text-sm">
            <label className="flex items-center gap-3">
              <input type="checkbox" className="size-4" checked={draft.show_banner} onChange={(e) => set("show_banner", e.target.checked)} />
              {tr("إظهار شريط العرض أعلى صفحة الأسعار", "Show the offer banner at the top of the pricing page")}
            </label>
            <label className="flex items-center gap-3">
              <input type="checkbox" className="size-4" checked={draft.is_active} onChange={(e) => set("is_active", e.target.checked)} />
              {tr("العرض مفعّل", "Offer switched on")}
            </label>
          </div>

          <fieldset className="grid gap-2 sm:col-span-2">
            <legend className="mb-2 text-sm font-bold">{tr("الباقات المشمولة وسعر العرض لكل باقة", "Included packages and each one's offer price")}</legend>
            <p className="text-xs text-slate-500">{tr("اكتب سعر العرض للباقات المشمولة فقط واترك الباقي فارغًا. نسبة الخصم تُحسب تلقائيًا من السعر الأصلي.", "Enter an offer price only for the included packages and leave the rest empty. The discount percent is worked out from the regular price.")}</p>
            {list.map((pkg) => {
              const raw = draft.prices[pkg.id] ?? "";
              const promo = Number(raw);
              const percent = raw && pkg.price !== null && promo > 0 && promo < pkg.price ? Math.floor(((pkg.price - promo) / pkg.price) * 100) : null;
              return (
                <label key={pkg.id} className="grid grid-cols-[minmax(0,1fr)_8rem_4.5rem] items-center gap-3 rounded-lg border border-white/[0.06] px-3 py-2 text-sm">
                  <span className="min-w-0">
                    <span className="block truncate font-bold" dir="auto">{pkg.name}</span>
                    <span className="block text-xs text-slate-400">
                      {pkg.price !== null ? `${tr("السعر الأصلي:", "Regular:")} ${num(pkg.price)} ${pkg.currency}` : tr("بدون سعر أصلي معتمد", "No approved regular price")}
                    </span>
                  </span>
                  <input
                    type="number" min="0" step="any" disabled={pkg.price === null} value={raw}
                    aria-label={tr(`سعر العرض لباقة ${pkg.name}`, `Offer price for ${pkg.name}`)}
                    onChange={(e) => setDraft((d) => ({ ...d, prices: { ...d.prices, [pkg.id]: e.target.value } }))}
                    className={input}
                  />
                  <span className="text-xs font-bold text-emerald-200">{percent !== null ? tr(`خصم ${percent}%`, `${percent}% off`) : ""}</span>
                </label>
              );
            })}
          </fieldset>
          <div className="flex flex-wrap gap-3 sm:col-span-2">
            <button type="submit" disabled={save.saving} className={primary}>{save.saving ? tr("جارٍ الحفظ...", "Saving...") : tr("حفظ العرض", "Save offer")}</button>
            <button type="button" onClick={() => setEditing(null)} className={outline}>{tr("إلغاء", "Cancel")}</button>
          </div>
        </form>
      ) : null}

      <div className="mt-4 space-y-3">
        {failed ? <Empty>{tr("تعذّر تحميل العروض.", "Could not load the offers.")}</Empty> : rows === null ? <Empty>{tr("جارٍ التحميل...", "Loading...")}</Empty> : rows.length === 0 ? <Empty>{tr("لا توجد عروض بعد.", "No offers yet.")}</Empty> : null}
        {(rows ?? []).map((p) => {
          const status = promoStatus(p, now);
          return (
            <div key={p.id} className={`${box} grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center`}>
              <div className="min-w-0">
                <h3 className="flex flex-wrap items-center gap-2 text-sm font-bold">
                  <span className="truncate" dir="auto">{p.name}</span>
                  <span className={`${chip} ${STATUS_TONE[status]}`}>{pick(PROMO_STATUS[status])}</span>
                </h3>
                <p className="mt-1 text-xs text-slate-400" dir="auto">
                  {tr("من", "From")} <span dir="ltr">{cairoText(p.starts_at)}</span> · {p.ends_at ? <>{tr("إلى", "to")} <span dir="ltr">{cairoText(p.ends_at)}</span></> : tr("بدون تاريخ نهاية", "no end date")} · {tr("توقيت القاهرة", "Cairo time")}
                </p>
                <p className="mt-1 text-xs text-slate-400">
                  {p.items.map((i) => `${list.find((k) => k.id === i.package_id)?.name ?? "?"}: ${num(Number(i.promo_price))}`).join(" · ")}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  {tr("طلبات بسعر العرض:", "Orders at the offer price:")} {num(p.orders_count)}{p.max_orders !== null ? ` / ${num(p.max_orders)}` : ""} · {pick(COUNTDOWN_NAMES[p.countdown])}
                </p>
              </div>
              <div className="flex shrink-0 flex-wrap gap-2">
                <button disabled={save.saving} onClick={() => void save.run(() => setPromotionActive(p.id, !p.is_active), p.is_active ? tr("تم إيقاف العرض.", "Offer switched off.") : tr("تم تشغيل العرض.", "Offer switched on."))} className={small}>
                  <Power className="size-3.5" /> {p.is_active ? tr("إيقاف", "Switch off") : tr("تشغيل", "Switch on")}
                </button>
                <button onClick={() => start(p)} className={small}><Pencil className="size-3.5" /> {tr("تعديل", "Edit")}</button>
                <button disabled={save.saving} onClick={() => { if (window.confirm(tr("حذف هذا العرض نهائيًا؟", "Delete this offer permanently?"))) void save.run(() => deletePromotion(p.id), tr("تم الحذف.", "Deleted.")); }} className={danger}>
                  <Trash2 className="size-3.5" /> {tr("حذف", "Delete")}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

type AddonDraft = { title_ar: string; title_en: string; price: string; price_from: boolean; is_published: boolean };
export function AdminAddons({ onChanged }: { onChanged: () => void }) {
  const { tr } = usePrefs();
  const [rows, setRows] = useState<AddonRow[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [editing, setEditing] = useState<AddonRow | "new" | null>(null);
  const [draft, setDraft] = useState<AddonDraft>({ title_ar: "", title_en: "", price: "", price_from: false, is_published: true });
  const reload = useCallback(() => {
    setFailed(false);
    loadAddonRows()
      .then(setRows)
      .catch((cause: unknown) => {
        console.error("[admin add-ons] load failed", cause);
        setFailed(true);
      });
    onChanged();
  }, [onChanged]);
  useEffect(reload, [reload]);
  const save = useSave(reload);
  const start = (row: AddonRow | "new") => {
    setEditing(row);
    setDraft(row === "new" ? { title_ar: "", title_en: "", price: "", price_from: false, is_published: true } : { title_ar: row.title_ar, title_en: row.title_en ?? "", price: String(row.price), price_from: row.price_from, is_published: row.is_published });
  };
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!editing) return;
    const price = Number(draft.price);
    if (!Number.isFinite(price) || price < 0) return;
    const ok = await save.run(
      () => saveAddon(editing === "new" ? null : editing.id, {
        title_ar: draft.title_ar.trim(), title_en: draft.title_en.trim() || null, price, price_from: draft.price_from, is_published: draft.is_published,
        currency: editing === "new" ? "EGP" : editing.currency,
        sort_order: editing === "new" ? (rows ?? []).reduce((m, r) => Math.max(m, r.sort_order), 0) + 1 : editing.sort_order,
      }),
      tr("تم حفظ الخدمة.", "Add-on saved."),
    );
    if (ok) setEditing(null);
  };
  const swap = (i: number, j: number) => {
    const a = rows?.[i];
    const b = rows?.[j];
    if (!a || !b) return;
    void save.run(async () => {
      const { id: _a, ...first } = a;
      const { id: _b, ...second } = b;
      await saveAddon(a.id, { ...first, sort_order: b.sort_order });
      await saveAddon(b.id, { ...second, sort_order: a.sort_order });
    }, tr("تم تغيير الترتيب.", "Order changed."));
  };
  return (
    <section className={card}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold">{tr("الخدمات الإضافية", "Add-on services")}</h2>
          <p className="mt-1 text-sm text-slate-400">{tr("خدمات بأسعار منفصلة تظهر في صفحة الأسعار ويختار منها العميل عند طلب الباقة.", "Separately priced services shown on the pricing page; the customer picks from them when ordering a package.")}</p>
        </div>
        <button onClick={() => start("new")} className={primary}><Plus className="size-4" /> {tr("خدمة إضافية جديدة", "New add-on")}</button>
      </div>
      <div className="mt-3"><FormStatus error={save.error} done={editing ? null : save.done} /></div>
      {editing ? (
        <form onSubmit={(e) => void submit(e)} className={`${box} mt-4 grid gap-3 sm:grid-cols-2`}>
          <label className="grid gap-2 text-sm">{tr("اسم الخدمة بالعربية", "Name in Arabic")}<input required value={draft.title_ar} onChange={(e) => setDraft({ ...draft, title_ar: e.target.value })} className={input} /></label>
          <label className="grid gap-2 text-sm">{tr("اسم الخدمة بالإنجليزية", "Name in English")}<input value={draft.title_en} onChange={(e) => setDraft({ ...draft, title_en: e.target.value })} className={input} /></label>
          <label className="grid gap-2 text-sm">{tr("السعر (ج.م)", "Price (EGP)")}<input type="number" min="0" step="any" required value={draft.price} onChange={(e) => setDraft({ ...draft, price: e.target.value })} className={input} /></label>
          <div className="grid content-end gap-3 text-sm">
            <label className="flex items-center gap-3"><input type="checkbox" className="size-4" checked={draft.price_from} onChange={(e) => setDraft({ ...draft, price_from: e.target.checked })} />{tr("السعر «يبدأ من»", "Price is a starting price (from)")}</label>
            <label className="flex items-center gap-3"><input type="checkbox" className="size-4" checked={draft.is_published} onChange={(e) => setDraft({ ...draft, is_published: e.target.checked })} />{tr("تظهر للعملاء", "Shown to customers")}</label>
          </div>
          <div className="flex flex-wrap gap-3 sm:col-span-2">
            <button type="submit" disabled={save.saving} className={primary}>{save.saving ? tr("جارٍ الحفظ...", "Saving...") : tr("حفظ", "Save")}</button>
            <button type="button" onClick={() => setEditing(null)} className={outline}>{tr("إلغاء", "Cancel")}</button>
          </div>
        </form>
      ) : null}
      <div className="mt-4 space-y-2">
        {failed ? <Empty>{tr("تعذّر تحميل الخدمات الإضافية.", "Could not load the add-ons.")}</Empty> : rows === null ? <Empty>{tr("جارٍ التحميل...", "Loading...")}</Empty> : rows.length === 0 ? <Empty>{tr("لا توجد خدمات إضافية بعد.", "No add-ons yet.")}</Empty> : null}
        {(rows ?? []).map((r, i) => (
          <div key={r.id} className={`${box} grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-3 text-sm`}>
            <div className="min-w-0">
              <p className="truncate font-bold" dir="auto">{r.title_ar}</p>
              <p className="mt-1 text-xs text-slate-400">
                {r.price_from ? `${tr("من", "from")} ` : ""}{num(Number(r.price))} {r.currency}
                {r.is_published ? "" : ` · ${tr("مخفية", "Hidden")}`}
              </p>
            </div>
            <div className="flex shrink-0 flex-wrap gap-2">
              <button aria-label={tr("تحريك لأعلى", "Move up")} disabled={save.saving || i === 0} onClick={() => swap(i, i - 1)} className={small}><ArrowUp className="size-3.5" /></button>
              <button aria-label={tr("تحريك لأسفل", "Move down")} disabled={save.saving || i === (rows?.length ?? 0) - 1} onClick={() => swap(i, i + 1)} className={small}><ArrowDown className="size-3.5" /></button>
              <button onClick={() => start(r)} className={small}><Pencil className="size-3.5" /> {tr("تعديل", "Edit")}</button>
              <button disabled={save.saving} onClick={() => { if (window.confirm(tr("حذف هذه الخدمة؟", "Delete this add-on?"))) void save.run(() => deleteAddon(r.id), tr("تم الحذف.", "Deleted.")); }} className={danger}><Trash2 className="size-3.5" /></button>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

const LOG_FIELDS: Record<string, L> = {
  price: l("السعر الأصلي", "Regular price"),
  promo_price: l("سعر العرض", "Offer price"),
  points_price: l("السعر بالنقاط", "Price in points"),
  discount_percent: l("الخصم الدائم %", "Standing discount %"),
};
export function PriceLog({ clients }: { clients: ClientProfile[] }) {
  const { tr, pick } = usePrefs();
  const [rows, setRows] = useState<PriceLogRow[] | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    loadPriceLog()
      .then(setRows)
      .catch((cause: unknown) => {
        console.error("[admin price log] load failed", cause);
        setFailed(true);
      });
  }, []);
  const value = (v: number | null) => (v === null ? "—" : num(Number(v)));
  return (
    <section className={card}>
      <h2 className="text-xl font-bold">{tr("سجل تغييرات الأسعار", "Price change log")}</h2>
      <p className="mt-1 text-sm text-slate-400">{tr("يُسجَّل تلقائيًا كل تغيير في سعر باقة أو سعر عرض، ولا يمكن تعديله.", "Every change to a package price or an offer price is recorded automatically and cannot be edited.")}</p>
      <div className="mt-4 space-y-2">
        {failed ? <Empty>{tr("تعذّر تحميل السجل.", "Could not load the log.")}</Empty> : rows === null ? <Empty>{tr("جارٍ التحميل...", "Loading...")}</Empty> : rows.length === 0 ? <Empty>{tr("لا توجد تغييرات مسجلة بعد.", "No changes recorded yet.")}</Empty> : null}
        {(rows ?? []).map((r) => (
          <div key={r.id} className={`${box} grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-3 text-sm`}>
            <div className="min-w-0">
              <p className="truncate font-bold" dir="auto">{r.package_name} · {pick(LOG_FIELDS[r.field] ?? l(r.field, r.field))}{r.note ? ` (${r.note})` : ""}</p>
              <p className="mt-1 truncate text-xs text-slate-400">
                <span dir="ltr">{cairoText(r.created_at)}</span> · {r.changed_by ? (clients.find((c) => c.id === r.changed_by)?.full_name ?? tr("الإدارة", "Admin")) : tr("النظام", "System")}
              </p>
            </div>
            <span className="shrink-0 text-xs" dir="ltr">{value(r.old_value)} → <span className="font-bold text-[#86e2ff]">{value(r.new_value)}</span></span>
          </div>
        ))}
      </div>
    </section>
  );
}
