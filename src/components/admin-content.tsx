import { useQueryClient } from "@tanstack/react-query";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import {
  deleteContentRow,
  loadContentRows,
  saveContentRow,
  type ContentRow,
  type ContentTable,
} from "@/lib/admin-data";
import { usePrefs, type L } from "@/lib/preferences";
import { area, card, FormStatus, input, primary, useSave } from "./portal-sections";

type FieldType = "text" | "textarea" | "number" | "bool" | "lines" | "url";
type FieldDef = { key: string; label: L; type: FieldType; required?: boolean };
type TableDef = { table: ContentTable; label: L; titleKey: string; fields: FieldDef[] };

const published: FieldDef = { key: "is_published", label: { ar: "منشور في الموقع", en: "Published on the site" }, type: "bool" };
const order: FieldDef = { key: "sort_order", label: { ar: "الترتيب", en: "Order" }, type: "number" };

const TABLES: TableDef[] = [
  {
    table: "services",
    label: { ar: "الخدمات", en: "Services" },
    titleKey: "title_ar",
    fields: [
      { key: "title_ar", label: { ar: "الاسم بالعربية", en: "Name in Arabic" }, type: "text", required: true },
      { key: "title_en", label: { ar: "الاسم بالإنجليزية", en: "Name in English" }, type: "text", required: true },
      { key: "summary_ar", label: { ar: "الوصف بالعربية", en: "Description in Arabic" }, type: "textarea" },
      { key: "summary_en", label: { ar: "الوصف بالإنجليزية", en: "Description in English" }, type: "textarea" },
      { key: "base_price", label: { ar: "السعر يبدأ من", en: "Starting price" }, type: "number" },
      { key: "estimated_days", label: { ar: "مدة التنفيذ (أيام)", en: "Delivery time (days)" }, type: "number" },
      order,
      published,
    ],
  },
  {
    table: "packages",
    label: { ar: "الباقات", en: "Packages" },
    titleKey: "name",
    fields: [
      { key: "name", label: { ar: "اسم الباقة", en: "Package name" }, type: "text", required: true },
      { key: "price", label: { ar: "السعر", en: "Price" }, type: "number" },
      { key: "delivery_days", label: { ar: "مدة التسليم (أيام)", en: "Delivery time (days)" }, type: "number" },
      { key: "revision_rounds", label: { ar: "عدد جولات التعديل", en: "Revision rounds" }, type: "number" },
      { key: "features", label: { ar: "المميزات (كل ميزة في سطر)", en: "Features (one per line)" }, type: "lines" },
      published,
    ],
  },
  {
    table: "portfolio_items",
    label: { ar: "معرض الأعمال", en: "Portfolio" },
    titleKey: "title",
    fields: [
      { key: "title", label: { ar: "اسم المشروع", en: "Project name" }, type: "text", required: true },
      { key: "category", label: { ar: "التصنيف", en: "Category" }, type: "text" },
      { key: "summary", label: { ar: "نبذة", en: "Summary" }, type: "textarea" },
      { key: "image_url", label: { ar: "رابط الصورة", en: "Image link" }, type: "url" },
      { key: "live_url", label: { ar: "رابط الموقع", en: "Site link" }, type: "url" },
      published,
    ],
  },
  {
    table: "faqs",
    label: { ar: "الأسئلة الشائعة", en: "FAQs" },
    titleKey: "question_ar",
    fields: [
      { key: "question_ar", label: { ar: "السؤال بالعربية", en: "Question in Arabic" }, type: "text", required: true },
      { key: "answer_ar", label: { ar: "الإجابة بالعربية", en: "Answer in Arabic" }, type: "textarea", required: true },
      { key: "question_en", label: { ar: "السؤال بالإنجليزية", en: "Question in English" }, type: "text" },
      { key: "answer_en", label: { ar: "الإجابة بالإنجليزية", en: "Answer in English" }, type: "textarea" },
      order,
    ],
  },
];

type Draft = Record<string, string | boolean>;

function toDraft(def: TableDef, row: ContentRow | null): Draft {
  const draft: Draft = {};
  for (const field of def.fields) {
    const value = row?.[field.key];
    if (field.type === "bool") draft[field.key] = row ? value !== false : true;
    else if (field.type === "lines") draft[field.key] = Array.isArray(value) ? value.map(String).join("\n") : "";
    else draft[field.key] = value === null || value === undefined ? "" : String(value);
  }
  return draft;
}

/** Turns the form's text into the values stored in the table: empty becomes null, numbers and lists are parsed. */
export function toValues(fields: { key: string; type: FieldType }[], draft: Draft): Record<string, unknown> {
  const values: Record<string, unknown> = {};
  for (const field of fields) {
    const raw = draft[field.key];
    if (field.type === "bool") values[field.key] = raw === true;
    else if (field.type === "lines")
      values[field.key] = String(raw ?? "")
        .split("\n")
        .map((line) => line.trim())
        .filter(Boolean);
    else if (field.type === "number") {
      const text = String(raw ?? "").trim();
      values[field.key] = text === "" || !Number.isFinite(Number(text)) ? null : Number(text);
    } else values[field.key] = String(raw ?? "").trim() || null;
  }
  return values;
}

export function AdminContent() {
  const { tr, pick } = usePrefs();
  const queryClient = useQueryClient();
  const [tableName, setTableName] = useState<ContentTable>("services");
  const def = TABLES.find((t) => t.table === tableName) ?? TABLES[0]!;
  const [rows, setRows] = useState<ContentRow[] | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [editing, setEditing] = useState<ContentRow | "new" | null>(null);
  const [draft, setDraft] = useState<Draft>({});

  const reload = useCallback(() => {
    setLoadError(false);
    loadContentRows(tableName)
      .then(setRows)
      .catch((cause: unknown) => {
        console.error("[admin] content load failed", cause);
        setLoadError(true);
      });
    // The public pages cache this content; refresh it so changes show at once.
    void queryClient.invalidateQueries();
  }, [queryClient, tableName]);
  const save = useSave(reload);

  useEffect(() => {
    setRows(null);
    setEditing(null);
    reload();
  }, [reload]);

  const startEdit = (row: ContentRow | "new") => {
    setEditing(row);
    setDraft(toDraft(def, row === "new" ? null : row));
  };
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!editing) return;
    const saved = await save.run(
      () => saveContentRow(def.table, editing === "new" ? null : editing.id, toValues(def.fields, draft)),
      tr("تم الحفظ.", "Saved."),
    );
    if (saved) setEditing(null);
  };

  return (
    <div className="mx-auto grid max-w-[1500px] gap-5">
      <div className="flex flex-wrap gap-2">
        {TABLES.map((t) => (
          <button
            key={t.table}
            onClick={() => setTableName(t.table)}
            className={`h-10 rounded-xl border px-4 text-sm ${t.table === def.table ? "border-[#64d9ff]/30 bg-[#64d9ff]/10 text-[#86e2ff]" : "border-white/10 text-slate-300"}`}
          >
            {pick(t.label)}
          </button>
        ))}
      </div>
      <section className={card}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-bold">
            {pick(def.label)}
            {rows ? <span className="ms-2 text-sm font-normal text-slate-500">({rows.length})</span> : null}
          </h2>
          <button onClick={() => startEdit("new")} className={primary}>
            <Plus className="size-4" /> {tr("إضافة", "Add")}
          </button>
        </div>
        <div className="mt-3">
          <FormStatus error={save.error} done={editing ? null : save.done} />
        </div>

        {editing ? (
          <form onSubmit={(e) => void submit(e)} className="mt-4 grid gap-3 rounded-xl border border-white/[0.06] bg-[#0d1120] p-4 sm:grid-cols-2">
            {def.fields.map((field) => {
              const value = draft[field.key];
              const set = (next: string | boolean) => setDraft((d) => ({ ...d, [field.key]: next }));
              if (field.type === "bool")
                return (
                  <label key={field.key} className="flex items-center gap-3 text-sm sm:col-span-2">
                    <input type="checkbox" checked={value === true} onChange={(e) => set(e.target.checked)} className="size-4" />
                    {pick(field.label)}
                  </label>
                );
              const wide = field.type === "textarea" || field.type === "lines" || field.type === "url";
              return (
                <label key={field.key} className={`grid gap-2 text-sm ${wide ? "sm:col-span-2" : ""}`}>
                  {pick(field.label)}
                  {field.type === "textarea" || field.type === "lines" ? (
                    <textarea rows={4} required={field.required === true} value={String(value ?? "")} onChange={(e) => set(e.target.value)} className={area} />
                  ) : (
                    <input
                      type={field.type === "number" ? "number" : field.type === "url" ? "url" : "text"}
                      {...(field.type === "number" ? { min: "0", step: "any" } : {})}
                      {...(field.type === "url" ? { dir: "ltr" } : {})}
                      required={field.required === true}
                      value={String(value ?? "")}
                      onChange={(e) => set(e.target.value)}
                      className={input}
                    />
                  )}
                </label>
              );
            })}
            <div className="flex flex-wrap gap-3 sm:col-span-2">
              <button type="submit" disabled={save.saving} className={primary}>
                {save.saving ? tr("جارٍ الحفظ...", "Saving...") : tr("حفظ", "Save")}
              </button>
              <button type="button" onClick={() => setEditing(null)} className="h-11 rounded-xl border border-white/10 px-4 text-sm">
                {tr("إلغاء", "Cancel")}
              </button>
            </div>
          </form>
        ) : null}

        <div className="mt-4 space-y-3">
          {loadError ? (
            <p className="rounded-xl bg-white/[0.03] p-5 text-sm text-red-200">{tr("تعذّر تحميل البيانات.", "Could not load the data.")}</p>
          ) : rows === null ? (
            <p className="rounded-xl bg-white/[0.03] p-5 text-sm text-slate-400">{tr("جارٍ التحميل...", "Loading...")}</p>
          ) : rows.length === 0 ? (
            <p className="rounded-xl bg-white/[0.03] p-5 text-sm text-slate-400">
              {tr("لا يوجد محتوى بعد. اضغط «إضافة» للبدء.", "Nothing here yet. Press Add to start.")}
            </p>
          ) : (
            rows.map((row) => (
              <div key={row.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/[0.06] bg-[#0d1120] p-4">
                <div className="min-w-0">
                  <h3 className="truncate text-sm font-bold">{String(row[def.titleKey] ?? "")}</h3>
                  {"is_published" in row && row["is_published"] === false ? (
                    <p className="mt-1 text-xs text-slate-500">{tr("غير منشور", "Not published")}</p>
                  ) : null}
                </div>
                <div className="flex gap-2">
                  <button onClick={() => startEdit(row)} className="inline-flex h-9 items-center gap-2 rounded-lg border border-white/10 px-3 text-xs">
                    <Pencil className="size-3.5" /> {tr("تعديل", "Edit")}
                  </button>
                  <button
                    disabled={save.saving}
                    onClick={() => {
                      if (window.confirm(tr("حذف هذا العنصر نهائيًا؟", "Delete this item permanently?")))
                        void save.run(() => deleteContentRow(def.table, row.id), tr("تم الحذف.", "Deleted."));
                    }}
                    className="inline-flex h-9 items-center gap-2 rounded-lg border border-red-400/30 px-3 text-xs text-red-200 disabled:opacity-60"
                  >
                    <Trash2 className="size-3.5" /> {tr("حذف", "Delete")}
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </section>
    </div>
  );
}
