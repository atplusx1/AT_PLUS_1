import { FileText, ImageIcon, Paperclip, Pencil, Trash2, UploadCloud } from "lucide-react";
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { applyDiscountCode, checkDiscountCode, creatorError } from "@/lib/creators";
import { usePrefs } from "@/lib/preferences";
import {
  attachmentUrl,
  checkUpload,
  createClientRequest,
  DEFAULT_UPLOAD_LIMITS,
  EMPTY_REQUEST_FORM,
  FEATURES,
  isImageUpload,
  loadUploadLimits,
  OWNERSHIP,
  PAGE_COUNTS,
  READY_ASSETS,
  readRequestDetails,
  requestToForm,
  saveUploadLimits,
  SITE_LANGUAGES,
  SITE_TYPES,
  UPLOAD_ACCEPT,
  UPLOAD_CEILING_MB,
  updateRequestDetails,
  type RequestAttachment,
  type RequestForm as RequestFormValues,
  type UploadLimits,
} from "@/lib/request-form";
import { area, card, FormStatus, input, primary, useSave } from "./portal-sections";

type L = { ar: string; en: string };

const group = "rounded-xl border border-white/[0.06] bg-[#0d1120]/60 p-4 sm:p-5";
const label = "grid gap-2 text-sm";
const sizeText = (bytes: number) => (bytes >= 1024 * 1024 ? `${(bytes / (1024 * 1024)).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`);

function Group({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <fieldset className={group}>
      <legend className="px-2 text-sm font-bold text-[#8fe0ff]">{title}</legend>
      {hint ? <p className="mb-3 text-xs text-slate-400">{hint}</p> : null}
      <div className="grid gap-4 lg:grid-cols-2">{children}</div>
    </fieldset>
  );
}

function Choice({
  legend,
  options,
  value,
  onChange,
}: {
  legend: string;
  options: Record<string, L>;
  value: string;
  onChange: (value: string) => void;
}) {
  const { pick } = usePrefs();
  return (
    <label className={label}>
      {legend}
      <select value={value} onChange={(event) => onChange(event.target.value)} className={input}>
        {Object.entries(options).map(([key, text]) => (
          <option key={key} value={key}>
            {pick(text)}
          </option>
        ))}
      </select>
    </label>
  );
}

function Chips({
  legend,
  options,
  values,
  onChange,
}: {
  legend: string;
  options: Record<string, L>;
  values: string[];
  onChange: (values: string[]) => void;
}) {
  const { pick } = usePrefs();
  return (
    <div className="grid gap-2 text-sm lg:col-span-2" role="group" aria-label={legend}>
      {legend}
      <div className="flex flex-wrap gap-2">
        {Object.entries(options).map(([key, text]) => {
          const on = values.includes(key);
          return (
            <label
              key={key}
              className={`cursor-pointer rounded-full border px-3 py-1.5 text-xs transition-colors ${
                on ? "border-[#64d9ff]/60 bg-[#64d9ff]/10 text-[#b9ecff]" : "border-white/10 text-slate-300 hover:bg-white/[0.04]"
              }`}
            >
              <input
                type="checkbox"
                className="sr-only"
                checked={on}
                onChange={() => onChange(on ? values.filter((v) => v !== key) : [...values, key])}
              />
              {pick(text)}
            </label>
          );
        })}
      </div>
    </div>
  );
}

type SetField = <K extends keyof RequestFormValues>(key: K, value: RequestFormValues[K]) => void;

/** The answer groups shared by the client's new request and the admin's edit of a saved one. */
function RequestFields({
  form,
  set,
  budgetMin,
  budgetMax,
  setBudgetMin,
  setBudgetMax,
}: {
  form: RequestFormValues;
  set: SetField;
  budgetMin: string;
  budgetMax: string;
  setBudgetMin: (value: string) => void;
  setBudgetMax: (value: string) => void;
}) {
  const { tr } = usePrefs();
  return (
    <>
        <Group title={tr("١. أساسيات المشروع", "1. Project basics")}>
          <label className={label}>
            {tr("اسم المشروع", "Project name")}
            <input required maxLength={150} value={form.title} onChange={(e) => set("title", e.target.value)} className={input} />
          </label>
          <Choice legend={tr("نوع الخدمة", "Service type")} options={SITE_TYPES} value={form.siteType} onChange={(v) => set("siteType", v)} />
          <label className={label}>
            {tr("مجال النشاط", "Business field")}
            <input
              maxLength={150}
              placeholder={tr("مثال: عيادة أسنان، متجر ملابس", "e.g. dental clinic, clothing store")}
              value={form.businessField}
              onChange={(e) => set("businessField", e.target.value)}
              className={input}
            />
          </label>
          <label className={label}>
            {tr("الجمهور المستهدف", "Target audience")}
            <input
              maxLength={200}
              placeholder={tr("من سيستخدم الموقع؟", "Who will use the site?")}
              value={form.targetAudience}
              onChange={(e) => set("targetAudience", e.target.value)}
              className={input}
            />
          </label>
          <label className={`${label} lg:col-span-2`}>
            {tr("وصف المشروع", "Project description")}
            <textarea maxLength={5000} rows={5} value={form.description} onChange={(e) => set("description", e.target.value)} className={area} />
          </label>
        </Group>

        <Group title={tr("٢. محتوى الموقع ووظائفه", "2. Pages and features")}>
          <Choice legend={tr("عدد الصفحات التقريبي", "Approximate number of pages")} options={PAGE_COUNTS} value={form.pageCount} onChange={(v) => set("pageCount", v)} />
          <Choice legend={tr("لغة الموقع", "Site language")} options={SITE_LANGUAGES} value={form.siteLanguage} onChange={(v) => set("siteLanguage", v)} />
          <Chips legend={tr("الوظائف المطلوبة", "Features you need")} options={FEATURES} values={form.features} onChange={(v) => set("features", v)} />
          <label className={`${label} lg:col-span-2`}>
            {tr("وظائف أخرى (اختياري)", "Other features (optional)")}
            <input maxLength={500} value={form.otherFeatures} onChange={(e) => set("otherFeatures", e.target.value)} className={input} />
          </label>
        </Group>

        <Group title={tr("٣. الدومين والاستضافة", "3. Domain and hosting")}>
          <Choice legend={tr("هل لديك دومين (اسم نطاق)؟", "Do you have a domain name?")} options={OWNERSHIP} value={form.hasDomain} onChange={(v) => set("hasDomain", v)} />
          {form.hasDomain === "yes" ? (
            <label className={label}>
              {tr("اسم الدومين", "Domain name")}
              <input dir="ltr" maxLength={150} placeholder="example.com" value={form.domainName} onChange={(e) => set("domainName", e.target.value)} className={input} />
            </label>
          ) : null}
          <Choice legend={tr("هل لديك استضافة؟", "Do you have hosting?")} options={OWNERSHIP} value={form.hasHosting} onChange={(v) => set("hasHosting", v)} />
        </Group>

        <Group title={tr("٤. التصميم والمواد الجاهزة", "4. Design and ready materials")}>
          <Chips legend={tr("ما المتوفر لديك الآن؟", "What do you already have?")} options={READY_ASSETS} values={form.readyAssets} onChange={(v) => set("readyAssets", v)} />
          <label className={label}>
            {tr("الألوان أو الشكل المفضل", "Preferred colours or style")}
            <input maxLength={300} value={form.style} onChange={(e) => set("style", e.target.value)} className={input} />
          </label>
          <label className={label}>
            {tr("مواقع تعجبك (رابط في كل سطر)", "Sites you like (one link per line)")}
            <textarea dir="ltr" rows={3} maxLength={1500} value={form.references} onChange={(e) => set("references", e.target.value)} className={area} />
          </label>
        </Group>

        <Group title={tr("٥. الميزانية والموعد", "5. Budget and timing")}>
          <label className={label}>
            {tr("الميزانية من (اختياري)", "Budget from (optional)")}
            <input type="number" min="0" step="0.01" value={budgetMin} onChange={(e) => setBudgetMin(e.target.value)} className={input} />
          </label>
          <label className={label}>
            {tr("إلى (اختياري)", "To (optional)")}
            <input type="number" min="0" step="0.01" value={budgetMax} onChange={(e) => setBudgetMax(e.target.value)} className={input} />
          </label>
          <label className={label}>
            {tr("موعد التسليم المطلوب (اختياري)", "Preferred delivery date (optional)")}
            <input type="date" value={form.deadline} onChange={(e) => set("deadline", e.target.value)} className={input} />
          </label>
        </Group>
    </>
  );
}

/** null when the two budget inputs are usable, otherwise which one is wrong. */
function budgetProblem(min: number | null, max: number | null): "min" | "max" | null {
  if (min !== null && (!Number.isFinite(min) || min < 0)) return "min";
  if (max !== null && (!Number.isFinite(max) || max < 0 || (min !== null && max < min))) return "max";
  return null;
}

export function RequestForm({ userId, onCreated }: { userId: string; onCreated: () => void }) {
  const { tr } = usePrefs();
  const [form, setForm] = useState<RequestFormValues>(EMPTY_REQUEST_FORM);
  const [budgetMin, setBudgetMin] = useState("");
  const [budgetMax, setBudgetMax] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [limits, setLimits] = useState<UploadLimits>(DEFAULT_UPLOAD_LIMITS);
  const [fileError, setFileError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [code, setCode] = useState("");
  // What the last check said about the typed code: the discount it gives, or that it is not valid.
  const [codeState, setCodeState] = useState<{ code: string; percent: number | null } | null>(null);
  const [checking, setChecking] = useState(false);
  const [sent, setSent] = useState<string | null>(null);
  const cleanCode = code.trim().toUpperCase();

  const checkCode = async (): Promise<number | null> => {
    if (!cleanCode) return null;
    setChecking(true);
    try {
      const result = await checkDiscountCode(cleanCode);
      const percent = result.ok ? Number(result.percent ?? 0) : null;
      setCodeState({ code: cleanCode, percent });
      return percent;
    } catch (cause) {
      console.error("[client portal] discount code check failed:", cause instanceof Error ? cause.message : cause);
      setCodeState({ code: cleanCode, percent: null });
      return null;
    } finally {
      setChecking(false);
    }
  };

  useEffect(() => {
    let live = true;
    void loadUploadLimits().then((value) => {
      if (live) setLimits(value);
    });
    return () => {
      live = false;
    };
  }, []);

  const set = <K extends keyof RequestFormValues>(key: K, value: RequestFormValues[K]) =>
    setForm((current) => ({ ...current, [key]: value }));

  const addFiles = (picked: FileList | null) => {
    if (!picked) return;
    const next = [...files];
    const problems: string[] = [];
    for (const file of Array.from(picked)) {
      if (next.length >= limits.maxFiles) {
        problems.push(tr(`الحد الأقصى ${limits.maxFiles} مرفقات للطلب.`, `A request takes up to ${limits.maxFiles} attachments.`));
        break;
      }
      const problem = checkUpload(file, limits);
      if (problem === "image_too_large") {
        problems.push(tr(`«${file.name}»: حجم الصورة أكبر من ${limits.imageMb} ميجا.`, `“${file.name}”: images must be ${limits.imageMb} MB or smaller.`));
      } else if (problem === "file_too_large") {
        problems.push(tr(`«${file.name}»: حجم الملف أكبر من ${limits.fileMb} ميجا.`, `“${file.name}”: files must be ${limits.fileMb} MB or smaller.`));
      } else if (problem === "type") {
        problems.push(tr(`«${file.name}»: نوع الملف غير مسموح.`, `“${file.name}”: this file type is not allowed.`));
      } else {
        next.push(file);
      }
    }
    setFiles(next);
    setFileError(problems.length ? problems.join(" ") : null);
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    const min = budgetMin ? Number(budgetMin) : null;
    const max = budgetMax ? Number(budgetMax) : null;
    if (!userId) {
      setError(tr("تعذّر التحقق من الحساب. سجّل الدخول مرة أخرى.", "Could not verify the account. Sign in again."));
      return;
    }
    const problem = budgetProblem(min, max);
    if (problem) {
      setError(
        problem === "min"
          ? tr("أدخل حدًا أدنى صحيحًا للميزانية.", "Enter a valid minimum budget.")
          : tr("أدخل حدًا أعلى صحيحًا لا يقل عن الحد الأدنى.", "Enter a valid maximum budget greater than or equal to the minimum."),
      );
      return;
    }
    setSaving(true);
    try {
      // A typed code is checked before anything is sent, so a wrong one never costs the customer a second request.
      if (cleanCode && (codeState?.code === cleanCode ? codeState.percent : await checkCode()) === null) {
        setError(tr("كود الخصم غير صالح. صحّحه أو احذفه ثم أرسل الطلب.", "The discount code is not valid. Fix it or clear it, then send the request."));
        return;
      }
      const requestNumber = await createClientRequest(userId, { ...form, budgetMin: min, budgetMax: max }, files);
      if (cleanCode) {
        try {
          const applied = await applyDiscountCode(requestNumber, cleanCode);
          setSent(tr(`تم إرسال طلبك وتطبيق خصم ${Number(applied.percent)}%.`, `Your request was sent with a ${Number(applied.percent)}% discount.`));
        } catch (cause) {
          console.error("[client portal] discount code not applied:", cause instanceof Error ? cause.message : cause);
          const reason = creatorError(cause);
          setSent(tr(`تم إرسال طلبك، لكن لم يُطبَّق كود الخصم: ${reason.ar}`, `Your request was sent, but the discount code was not applied: ${reason.en}`));
        }
        return;
      }
      onCreated();
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : "";
      console.error("[client portal] failed to create service request:", message);
      setError(
        message.startsWith("upload:")
          ? tr("تعذّر رفع المرفقات الآن. احذف المرفقات وأرسل الطلب، أو حاول لاحقًا.", "The attachments could not be uploaded right now. Remove them and send the request, or try again later.")
          : tr("تعذّر إرسال الطلب الآن. حاول مرة أخرى.", "The request could not be sent right now. Please try again."),
      );
    } finally {
      setSaving(false);
    }
  };

  if (sent) {
    return (
      <section className={card}>
        <h2 className="text-xl font-bold">{tr("طلب خدمة جديدة", "New service request")}</h2>
        <p role="status" className="mt-4 rounded-xl border border-emerald-400/20 bg-emerald-400/5 p-4 text-sm text-emerald-100">
          {sent}
        </p>
        <button type="button" onClick={onCreated} className={`${primary} mt-4`}>
          {tr("عرض طلباتي", "View my requests")}
        </button>
      </section>
    );
  }

  return (
    <section className={card}>
      <h2 className="text-xl font-bold">{tr("طلب خدمة جديدة", "New service request")}</h2>
      <p className="mt-2 text-sm text-slate-400">
        {tr(
          "كلما كانت التفاصيل أوضح، وصلك عرض السعر أسرع وأدق. الحقول المطلوبة: اسم المشروع فقط.",
          "The clearer the details, the faster and more accurate your quote. Only the project name is required.",
        )}
      </p>
      <form onSubmit={(event) => void submit(event)} className="mt-6 grid gap-5">
        <RequestFields
          form={form}
          set={set}
          budgetMin={budgetMin}
          budgetMax={budgetMax}
          setBudgetMin={setBudgetMin}
          setBudgetMax={setBudgetMax}
        />

        <Group
          title={tr("٦. صور وملفات", "6. Images and files")}
          hint={tr(
            `حتى ${limits.maxFiles} مرفقات: الصورة حتى ${limits.imageMb} ميجا، والملف (PDF، Word، Excel، PowerPoint، ZIP، نص) حتى ${limits.fileMb} ميجا.`,
            `Up to ${limits.maxFiles} attachments: images up to ${limits.imageMb} MB, files (PDF, Word, Excel, PowerPoint, ZIP, text) up to ${limits.fileMb} MB.`,
          )}
        >
          <div className="grid gap-3 lg:col-span-2">
            <label className="flex cursor-pointer flex-col items-center gap-2 rounded-xl border border-dashed border-white/15 p-5 text-center text-sm text-slate-300 hover:bg-white/[0.03]">
              <UploadCloud className="size-6 text-[#64d9ff]" aria-hidden />
              {tr("اختر صورًا أو ملفات", "Choose images or files")}
              <input
                type="file"
                multiple
                accept={UPLOAD_ACCEPT}
                className="sr-only"
                onChange={(event) => {
                  addFiles(event.target.files);
                  event.target.value = "";
                }}
              />
            </label>
            {fileError ? (
              <p role="alert" className="rounded-xl border border-amber-400/20 bg-amber-400/5 p-3 text-sm text-amber-100">
                {fileError}
              </p>
            ) : null}
            {files.length ? (
              <ul className="grid gap-2" aria-label={tr("المرفقات المختارة", "Selected attachments")}>
                {files.map((file, index) => (
                  <li key={`${file.name}-${index}`} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-lg border border-white/[0.07] px-3 py-2 text-sm">
                    {isImageUpload(file) ? <ImageIcon className="size-4 shrink-0 text-[#64d9ff]" aria-hidden /> : <FileText className="size-4 shrink-0 text-[#b3a6ff]" aria-hidden />}
                    <span className="min-w-0 truncate">
                      {file.name} <span className="text-xs text-slate-500">· {sizeText(file.size)}</span>
                    </span>
                    <button
                      type="button"
                      aria-label={tr(`حذف ${file.name}`, `Remove ${file.name}`)}
                      onClick={() => setFiles(files.filter((_, i) => i !== index))}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-white/[0.06] hover:text-red-300"
                    >
                      <Trash2 className="size-4" aria-hidden />
                    </button>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        </Group>

        <Group title={tr("٧. كود الخصم (اختياري)", "7. Discount code (optional)")}>
          <div className="grid gap-2 text-sm lg:col-span-2">
            <label htmlFor="request-discount-code">{tr("كود الخصم", "Discount code")}</label>
            <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2 sm:max-w-md">
              <input
                id="request-discount-code"
                dir="ltr"
                maxLength={24}
                autoComplete="off"
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                className={`${input} font-mono`}
              />
              <button
                type="button"
                disabled={!cleanCode || checking}
                onClick={() => void checkCode()}
                className="inline-flex h-11 items-center rounded-xl border border-[#64d9ff]/40 px-4 text-sm text-[#b9ecff] hover:bg-[#64d9ff]/10 disabled:opacity-50"
              >
                {checking ? tr("جارٍ التحقق...", "Checking...") : tr("تحقق", "Check")}
              </button>
            </div>
            {codeState && codeState.code === cleanCode ? (
              codeState.percent === null ? (
                <p role="alert" className="text-sm text-red-300">{tr("كود غير صالح", "Invalid code")}</p>
              ) : (
                <p role="status" className="text-sm text-emerald-300">{tr(`خصم ${codeState.percent}%`, `${codeState.percent}% discount`)}</p>
              )
            ) : null}
          </div>
        </Group>

        <FormStatus error={error} done={null} />
        <button type="submit" disabled={saving} className={`${primary} lg:w-fit`}>
          {saving ? tr("جارٍ الإرسال...", "Submitting...") : tr("إرسال الطلب", "Submit request")}
        </button>
      </form>
    </section>
  );
}

function AttachmentButton({ attachment }: { attachment: RequestAttachment }) {
  const { tr } = usePrefs();
  const [state, setState] = useState<"idle" | "busy" | "failed">("idle");
  const open = async () => {
    setState("busy");
    // Opened before the await so the browser does not treat it as a pop-up.
    const tab = window.open("", "_blank");
    try {
      const url = await attachmentUrl(attachment.path);
      if (tab) tab.location.href = url;
      else window.location.href = url;
      setState("idle");
    } catch (cause) {
      tab?.close();
      console.error("[requests] attachment:", cause instanceof Error ? cause.message : cause);
      setState("failed");
    }
  };
  return (
    <button
      type="button"
      disabled={state === "busy"}
      onClick={() => void open()}
      className="inline-flex max-w-full items-center gap-2 rounded-lg border border-white/10 px-3 py-1.5 text-xs hover:bg-white/[0.04] disabled:opacity-60"
    >
      {attachment.kind === "image" ? <ImageIcon className="size-3.5 shrink-0" aria-hidden /> : <Paperclip className="size-3.5 shrink-0" aria-hidden />}
      <span className="min-w-0 truncate">{attachment.name}</span>
      <span className="shrink-0 text-slate-500">{state === "failed" ? tr("تعذّر الفتح", "Could not open") : sizeText(attachment.size)}</span>
    </button>
  );
}

/** Everything the client answered beyond the title and description; renders nothing for a request without answers. */
export function RequestDetailsView({ specs, designPrefs }: { specs: unknown; designPrefs: unknown }) {
  const { tr, pick } = usePrefs();
  const d = readRequestDetails(specs, designPrefs);
  const named = (options: Record<string, L>, key: string) => {
    const text = options[key];
    return text ? pick(text) : key;
  };
  const list = (options: Record<string, L>, keys: string[]) => keys.map((key) => named(options, key)).join("، ");
  const domain = d.hasDomain ? `${named(OWNERSHIP, d.hasDomain)}${d.domainName ? ` (${d.domainName})` : ""}` : "";
  const rows: [string, string][] = [
    [tr("مجال النشاط", "Business field"), d.businessField],
    [tr("الجمهور المستهدف", "Target audience"), d.targetAudience],
    [tr("عدد الصفحات", "Pages"), d.pageCount ? named(PAGE_COUNTS, d.pageCount) : d.pages.join("، ")],
    [tr("لغة الموقع", "Site language"), d.siteLanguage ? named(SITE_LANGUAGES, d.siteLanguage) : ""],
    [tr("الوظائف المطلوبة", "Features"), [list(FEATURES, d.features), d.otherFeatures].filter(Boolean).join("، ")],
    [tr("الدومين", "Domain"), domain],
    [tr("الاستضافة", "Hosting"), d.hasHosting ? named(OWNERSHIP, d.hasHosting) : ""],
    [tr("المتوفر لدى العميل", "Ready materials"), list(READY_ASSETS, d.readyAssets)],
    [tr("الشكل المفضل", "Preferred style"), d.style],
    [tr("موعد التسليم المطلوب", "Preferred delivery date"), d.deadline],
  ];
  const filled = rows.filter(([, value]) => value !== "");
  if (!filled.length && !d.references.length && !d.attachments.length) return null;
  return (
    <div className="mt-3 grid gap-3 rounded-lg border border-white/[0.06] bg-white/[0.02] p-3 text-xs" data-testid="request-details">
      {filled.length ? (
        <dl className="grid gap-x-6 gap-y-2 sm:grid-cols-2">
          {filled.map(([name, value]) => (
            <div key={name} className="min-w-0">
              <dt className="text-slate-500">{name}</dt>
              <dd className="mt-0.5 break-words text-slate-200">{value}</dd>
            </div>
          ))}
        </dl>
      ) : null}
      {d.references.length ? (
        <div>
          <p className="text-slate-500">{tr("مواقع مرجعية", "Reference sites")}</p>
          <ul className="mt-1 grid gap-1" dir="ltr">
            {d.references.map((link) =>
              /^https?:\/\//i.test(link) ? (
                <li key={link} className="truncate">
                  <a href={link} target="_blank" rel="noreferrer noopener" className="text-[#8fe0ff] hover:underline">
                    {link}
                  </a>
                </li>
              ) : (
                <li key={link} className="truncate text-slate-200">
                  {link}
                </li>
              ),
            )}
          </ul>
        </div>
      ) : null}
      {d.attachments.length ? (
        <div>
          <p className="text-slate-500">{tr("المرفقات", "Attachments")}</p>
          <div className="mt-1.5 flex flex-wrap gap-2">
            {d.attachments.map((attachment) => (
              <AttachmentButton key={attachment.path} attachment={attachment} />
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}

/** Admin control for the largest image and file a client may attach to a request. */
type EditableRequest = {
  id: string;
  title: string;
  site_type: string;
  description: string | null;
  budget_min: number | null;
  budget_max: number | null;
  specs?: unknown;
  design_prefs?: unknown;
};

/** The admin's edit of what the client answered: every field of the form, and removing attachments. */
export function RequestEditor({ request, onSaved }: { request: EditableRequest; onSaved: () => void }) {
  const { tr } = usePrefs();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<RequestFormValues>(() => requestToForm(request));
  const [budgetMin, setBudgetMin] = useState(request.budget_min?.toString() ?? "");
  const [budgetMax, setBudgetMax] = useState(request.budget_max?.toString() ?? "");
  const [attachments, setAttachments] = useState(() => readRequestDetails(request.specs, request.design_prefs).attachments);
  const [problem, setProblem] = useState<string | null>(null);
  const save = useSave(onSaved);
  const set: SetField = (key, value) => setForm((current) => ({ ...current, [key]: value }));

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const min = budgetMin ? Number(budgetMin) : null;
    const max = budgetMax ? Number(budgetMax) : null;
    if (budgetProblem(min, max)) {
      setProblem(tr("راجع قيم الميزانية: الحد الأعلى لا يقل عن الأدنى.", "Check the budget: the maximum cannot be below the minimum."));
      return;
    }
    setProblem(null);
    void save.run(
      () => updateRequestDetails(request, { ...form, budgetMin: min, budgetMax: max }, attachments),
      tr("تم حفظ بيانات الطلب.", "Request details saved."),
    );
  };

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="mt-3 inline-flex h-9 items-center gap-2 rounded-lg border border-white/10 px-3 text-xs hover:bg-white/[0.04]"
      >
        <Pencil className="size-3.5" aria-hidden />
        {tr("تعديل بيانات الطلب", "Edit request details")}
      </button>
    );
  }

  return (
    <form onSubmit={submit} className="mt-4 grid gap-5 rounded-xl border border-[#64d9ff]/20 p-3 sm:p-4" aria-label={tr("تعديل بيانات الطلب", "Edit request details")}>
      <RequestFields form={form} set={set} budgetMin={budgetMin} budgetMax={budgetMax} setBudgetMin={setBudgetMin} setBudgetMax={setBudgetMax} />
      {attachments.length ? (
        <Group title={tr("المرفقات", "Attachments")} hint={tr("المرفق المحذوف يُمسح نهائيًا عند الحفظ.", "A removed attachment is deleted for good when you save.")}>
          <ul className="grid gap-2 lg:col-span-2">
            {attachments.map((attachment) => (
              <li key={attachment.path} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-lg border border-white/[0.07] px-3 py-2 text-sm">
                <span className="min-w-0 truncate">
                  {attachment.name} <span className="text-xs text-slate-500">· {sizeText(attachment.size)}</span>
                </span>
                <button
                  type="button"
                  aria-label={tr(`حذف ${attachment.name}`, `Remove ${attachment.name}`)}
                  onClick={() => setAttachments(attachments.filter((a) => a.path !== attachment.path))}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-white/[0.06] hover:text-red-300"
                >
                  <Trash2 className="size-4" aria-hidden />
                </button>
              </li>
            ))}
          </ul>
        </Group>
      ) : null}
      <FormStatus error={problem ?? save.error} done={save.done} />
      <div className="flex flex-wrap gap-3">
        <button type="submit" disabled={save.saving} className={primary}>
          {save.saving ? tr("جارٍ الحفظ...", "Saving...") : tr("حفظ بيانات الطلب", "Save request details")}
        </button>
        <button type="button" onClick={() => setOpen(false)} className="inline-flex h-11 items-center rounded-xl border border-white/10 px-4 text-sm">
          {tr("إغلاق", "Close")}
        </button>
      </div>
    </form>
  );
}

export function UploadLimitsCard() {
  const { tr } = usePrefs();
  const [imageMb, setImageMb] = useState(String(DEFAULT_UPLOAD_LIMITS.imageMb));
  const [fileMb, setFileMb] = useState(String(DEFAULT_UPLOAD_LIMITS.fileMb));
  const [maxFiles, setMaxFiles] = useState(String(DEFAULT_UPLOAD_LIMITS.maxFiles));
  const save = useSave(() => undefined);

  useEffect(() => {
    let live = true;
    void loadUploadLimits().then((limits) => {
      if (!live) return;
      setImageMb(String(limits.imageMb));
      setFileMb(String(limits.fileMb));
      setMaxFiles(String(limits.maxFiles));
    });
    return () => {
      live = false;
    };
  }, []);

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void save.run(
      () => saveUploadLimits({ imageMb: Number(imageMb), fileMb: Number(fileMb), maxFiles: Number(maxFiles) }),
      tr("تم حفظ حدود الرفع.", "Upload limits saved."),
    );
  };

  return (
    <form onSubmit={submit} className="rounded-xl border border-white/[0.06] bg-[#0d1120] p-4">
      <h3 className="text-sm font-bold">{tr("حدود مرفقات الطلبات", "Request attachment limits")}</h3>
      <p className="mt-1 text-xs text-slate-500">
        {tr(`الحد الأقصى الممكن ${UPLOAD_CEILING_MB} ميجا للملف الواحد.`, `The most a single file can be is ${UPLOAD_CEILING_MB} MB.`)}
      </p>
      <div className="mt-3 grid gap-3 sm:grid-cols-3">
        <label className={label}>
          {tr("أقصى حجم للصورة (ميجا)", "Largest image (MB)")}
          <input type="number" required min="0.1" max={UPLOAD_CEILING_MB} step="0.1" value={imageMb} onChange={(e) => setImageMb(e.target.value)} className={input} />
        </label>
        <label className={label}>
          {tr("أقصى حجم للملف (ميجا)", "Largest file (MB)")}
          <input type="number" required min="0.1" max={UPLOAD_CEILING_MB} step="0.1" value={fileMb} onChange={(e) => setFileMb(e.target.value)} className={input} />
        </label>
        <label className={label}>
          {tr("عدد المرفقات للطلب", "Attachments per request")}
          <input type="number" required min="1" max="20" step="1" value={maxFiles} onChange={(e) => setMaxFiles(e.target.value)} className={input} />
        </label>
      </div>
      <div className="mt-3 grid gap-3">
        <FormStatus error={save.error} done={save.done} />
        <button type="submit" disabled={save.saving} className={`${primary} w-fit`}>
          {tr("حفظ الحدود", "Save limits")}
        </button>
      </div>
    </form>
  );
}
