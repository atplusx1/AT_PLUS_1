import { Bot, CheckCircle2, Loader2, Plus, Trash2, XCircle } from "lucide-react";
import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import type { AdminData } from "@/lib/admin-data";
import {
  deleteKnowledge,
  loadAiSettings,
  loadFeedback,
  loadKnowledge,
  loadUserLimits,
  parseLimit,
  removeUserLimit,
  saveAiSettings,
  saveKnowledge,
  saveUserLimit,
  setFeedbackStatus,
  summarizeUsage,
  type AiSettings,
  type FeedbackItem,
  type KnowledgeEntry,
  type UsageRow,
  type UserLimit,
} from "@/lib/ai-admin";
import { checkAssistantHealth, loadGeminiModels, type AssistantHealth } from "@/lib/assistant";
import { usePrefs } from "@/lib/preferences";
import { panel, useNumbers } from "./admin-dashboard";
import { area, FormStatus, input, primary, useSave } from "./portal-sections";

const ghost = "inline-flex h-9 items-center gap-2 rounded-lg border border-white/10 px-3 text-xs hover:bg-white/[0.05] disabled:opacity-60";
const label = "grid gap-2 text-sm";

export function AdminAi({ data, adminId, token, usage, reloadUsage }: { data: AdminData; adminId: string; token: string; usage: UsageRow[]; reloadUsage: () => void }) {
  const { tr } = usePrefs();
  const { num } = useNumbers();
  const [settings, setSettings] = useState<AiSettings | null>(null);
  const [knowledge, setKnowledge] = useState<KnowledgeEntry[]>([]);
  const [feedback, setFeedback] = useState<FeedbackItem[]>([]);
  const [limits, setLimits] = useState<UserLimit[]>([]);
  const [models, setModels] = useState<string[]>([]);
  const [keySet, setKeySet] = useState<boolean | null>(null);
  const [health, setHealth] = useState<AssistantHealth | null>(null);
  const [testing, setTesting] = useState(false);
  const [loadError, setLoadError] = useState(false);

  const reload = useCallback(async () => {
    try {
      const [s, k, f, l] = await Promise.all([loadAiSettings(), loadKnowledge(), loadFeedback(), loadUserLimits()]);
      setSettings(s);
      setKnowledge(k);
      setFeedback(f);
      setLimits(l);
      setLoadError(false);
    } catch (error) {
      console.error("[admin ai] failed to load", error);
      setLoadError(true);
    }
  }, []);

  useEffect(() => {
    void reload();
    loadGeminiModels(token)
      .then((result) => {
        setKeySet(result.keySet);
        setModels(result.models);
      })
      .catch((error: unknown) => console.error("[admin ai] model list failed", error));
  }, [reload, token]);

  const save = useSave(() => void reload());
  const today = useMemo(() => {
    const now = new Date();
    return summarizeUsage(usage, new Date(now.getFullYear(), now.getMonth(), now.getDate()).toISOString());
  }, [usage]);
  const week = useMemo(() => summarizeUsage(usage, ""), [usage]);

  const test = async () => {
    setTesting(true);
    try {
      setHealth(await checkAssistantHealth(token));
    } catch (error) {
      setHealth({ ok: false, keySet: keySet ?? false, model: settings?.model_name ?? "", error: error instanceof Error ? error.message : "failed" });
    } finally {
      setTesting(false);
      reloadUsage();
    }
  };

  if (loadError) {
    return (
      <div className={`${panel} p-6 text-sm text-red-200`}>
        {tr("تعذّر تحميل إعدادات المساعد.", "Could not load the assistant settings.")}
        <button onClick={() => void reload()} className={`${ghost} ms-3`}>{tr("إعادة المحاولة", "Retry")}</button>
      </div>
    );
  }
  if (!settings) return <p className="text-sm text-slate-400">{tr("جارٍ التحميل...", "Loading...")}</p>;

  const set = <K extends keyof AiSettings>(key: K, value: AiSettings[K]) => setSettings({ ...settings, [key]: value });
  const onSave = (e: FormEvent) => {
    e.preventDefault();
    void save.run(() => saveAiSettings(adminId, settings), tr("تم حفظ إعدادات المساعد.", "Assistant settings saved."));
  };
  const usageRows: [string, number, number][] = [
    [tr("ردود", "Replies"), today.replies, week.replies],
    [tr("إجراءات منفّذة", "Actions done"), today.actions, week.actions],
    [tr("طلبات تخطّت الحد", "Over the limit"), today.blocked, week.blocked],
    [tr("أخطاء", "Errors"), today.errors, week.errors],
  ];

  return (
    <div className="mx-auto grid max-w-[1500px] gap-4">
      <div className="grid gap-4 lg:grid-cols-[1fr_1.4fr]">
        <section className={`${panel} p-5`}>
          <h2 className="flex items-center gap-2 text-base font-bold"><Bot className="size-5 text-[#4fc3ff]" />{tr("حالة الاتصال بالذكاء الاصطناعي", "AI connection")}</h2>
          <ul className="mt-4 grid gap-3 text-sm">
            <li className="flex items-center gap-2">
              {keySet === null ? <Loader2 className="size-4 animate-spin text-slate-400" /> : keySet ? <CheckCircle2 className="size-4 text-emerald-400" /> : <XCircle className="size-4 text-red-400" />}
              {keySet === null
                ? tr("جارٍ فحص مفتاح Gemini...", "Checking the Gemini key...")
                : keySet
                  ? tr("مفتاح Gemini مضاف للموقع", "The Gemini key is set")
                  : tr("مفتاح Gemini غير مضاف في إعدادات المشروع، والمساعد لن يرد بدونه", "The Gemini key is missing from the project settings; the assistant cannot answer without it")}
            </li>
            <li className="flex items-center gap-2">
              {settings.enabled ? <CheckCircle2 className="size-4 text-emerald-400" /> : <XCircle className="size-4 text-amber-400" />}
              {settings.enabled ? tr("المساعد يعمل للعملاء", "The assistant is on for clients") : tr("المساعد متوقف", "The assistant is off")}
            </li>
            <li className="text-slate-400">{tr("النموذج:", "Model:")} <bdi className="text-slate-200">{settings.model_name}</bdi></li>
          </ul>
          <button onClick={() => void test()} disabled={testing} className={`${ghost} mt-4`}>
            {testing ? <Loader2 className="size-4 animate-spin" /> : null}
            {tr("اختبار الاتصال الآن", "Test the connection now")}
          </button>
          {health ? (
            <p role="status" className={`mt-3 text-sm ${health.ok ? "text-emerald-300" : "text-red-300"}`}>
              {health.ok ? tr("النموذج ردّ بنجاح.", "The model answered.") : `${tr("فشل الاختبار:", "Test failed:")} ${health.error ?? ""}`}
            </p>
          ) : null}
        </section>

        <section className={`${panel} p-5`}>
          <h2 className="text-base font-bold">{tr("استخدام المساعد", "Assistant usage")}</h2>
          <table className="mt-4 w-full text-sm">
            <thead className="text-xs text-slate-400">
              <tr><th className="pb-2 text-start font-normal" /><th className="pb-2 text-start font-normal">{tr("اليوم", "Today")}</th><th className="pb-2 text-start font-normal">{tr("آخر 7 أيام", "Last 7 days")}</th></tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06]">
              {usageRows.map(([name, a, b]) => (
                <tr key={name}><td className="py-2.5 text-slate-300">{name}</td><td className="font-bold">{num(a)}</td><td className="font-bold">{num(b)}</td></tr>
              ))}
              <tr><td className="py-2.5 text-slate-300">{tr("الرموز المستهلكة", "Tokens used")}</td><td className="font-bold">{num(today.tokens)}</td><td className="font-bold">{num(week.tokens)}</td></tr>
            </tbody>
          </table>
        </section>
      </div>

      <form onSubmit={onSave} className={`${panel} grid gap-4 p-5`}>
        <h2 className="text-base font-bold">{tr("إعدادات المساعد", "Assistant settings")}</h2>
        <label className="flex items-center gap-3 text-sm">
          <input type="checkbox" checked={settings.enabled} onChange={(e) => set("enabled", e.target.checked)} className="size-4 accent-[#22c3ee]" />
          {tr("تشغيل المساعد على الموقع", "Assistant is on")}
        </label>
        <div className="grid gap-4 md:grid-cols-3">
          <label className={label}>
            {tr("النموذج", "Model")}
            <input dir="ltr" list="gemini-models" value={settings.model_name} onChange={(e) => set("model_name", e.target.value)} className={input} />
            <datalist id="gemini-models">{models.map((m) => <option key={m} value={m} />)}</datalist>
          </label>
          <label className={label}>
            {tr("الحد اليومي لكل عميل", "Daily limit per client")}
            <input dir="ltr" inputMode="numeric" value={String(settings.daily_limit_client)} onChange={(e) => set("daily_limit_client", parseLimit(e.target.value) ?? settings.daily_limit_client)} className={input} />
          </label>
          <label className={label}>
            {tr("الحد اليومي للمدير", "Daily limit per admin")}
            <input dir="ltr" inputMode="numeric" value={String(settings.daily_limit_admin)} onChange={(e) => set("daily_limit_admin", parseLimit(e.target.value) ?? settings.daily_limit_admin)} className={input} />
          </label>
        </div>
        <label className={label}>
          {tr("تعليمات المساعد", "Assistant instructions")}
          <textarea rows={6} value={settings.system_prompt} onChange={(e) => set("system_prompt", e.target.value)} className={area} />
        </label>
        <div className="grid gap-4 md:grid-cols-2">
          <label className={label}>
            {tr("رسالة الترحيب (عربي)", "Welcome message (Arabic)")}
            <textarea rows={2} dir="rtl" value={settings.welcome_message_ar} onChange={(e) => set("welcome_message_ar", e.target.value)} className={area} />
          </label>
          <label className={label}>
            {tr("رسالة الترحيب (إنجليزي)", "Welcome message (English)")}
            <textarea rows={2} dir="ltr" value={settings.welcome_message_en} onChange={(e) => set("welcome_message_en", e.target.value)} className={area} />
          </label>
        </div>
        <FormStatus error={save.error} done={save.done} />
        <button type="submit" disabled={save.saving} className={`${primary} justify-self-start`}>{tr("حفظ الإعدادات", "Save settings")}</button>
      </form>

      <div className="grid gap-4 lg:grid-cols-2">
        <KnowledgeBox entries={knowledge} reload={() => void reload()} />
        <LimitsBox data={data} adminId={adminId} limits={limits} reload={() => void reload()} />
      </div>

      <section className={`${panel} p-5`}>
        <h2 className="text-base font-bold">{tr("تقييمات العملاء لردود المساعد", "Client feedback on answers")} <span className="text-sm font-normal text-slate-500">({feedback.length})</span></h2>
        <div className="mt-4 grid gap-3">
          {feedback.length ? (
            feedback.slice(0, 30).map((f) => (
              <div key={f.id} className="rounded-xl border border-white/[0.06] bg-[#0b1130] p-4 text-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className={f.rating === "helpful" ? "text-emerald-300" : "text-amber-300"}>
                    {f.rating === "helpful" ? tr("مفيد", "Helpful") : f.rating === "report" ? tr("بلاغ", "Report") : tr("غير مفيد", "Not helpful")}
                    <span className="ms-2 text-xs text-slate-500">{new Date(f.created_at).toLocaleString()}</span>
                  </span>
                  {f.review_status === "resolved" ? (
                    <span className="text-xs text-slate-500">{tr("تمت المراجعة", "Reviewed")}</span>
                  ) : (
                    <button onClick={() => void save.run(() => setFeedbackStatus(adminId, f.id, "resolved"), tr("تم التحديث.", "Updated."))} className={ghost}>{tr("تمت المراجعة", "Mark reviewed")}</button>
                  )}
                </div>
                {f.comment ? <p className="mt-2 text-slate-200">{f.comment}</p> : null}
                {f.answer ? <p className="mt-2 line-clamp-3 text-xs text-slate-400">{f.answer}</p> : null}
              </div>
            ))
          ) : (
            <p className="text-sm text-slate-400">{tr("لا توجد تقييمات حتى الآن.", "No feedback yet.")}</p>
          )}
        </div>
      </section>
    </div>
  );
}

function KnowledgeBox({ entries, reload }: { entries: KnowledgeEntry[]; reload: () => void }) {
  const { tr } = usePrefs();
  const save = useSave(reload);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const add = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) return;
    const ok = await save.run(
      () => saveKnowledge(null, { title: title.trim(), content: content.trim(), category: null, is_active: true, sort_order: entries.length }),
      tr("تمت إضافة المعلومة.", "Entry added."),
    );
    if (ok) {
      setTitle("");
      setContent("");
    }
  };
  return (
    <section className={`${panel} p-5`}>
      <h2 className="text-base font-bold">{tr("قاعدة معرفة المساعد", "Assistant knowledge base")} <span className="text-sm font-normal text-slate-500">({entries.length})</span></h2>
      <div className="mt-4 grid max-h-72 gap-2 overflow-y-auto">
        {entries.map((k) => (
          <div key={k.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3 rounded-xl border border-white/[0.06] bg-[#0b1130] p-3 text-sm">
            <div className="min-w-0">
              <div className={`truncate font-bold ${k.is_active ? "" : "text-slate-500 line-through"}`}>{k.title}</div>
              <p className="mt-1 line-clamp-2 text-xs text-slate-400">{k.content}</p>
            </div>
            <div className="flex shrink-0 gap-1.5">
              <button onClick={() => void save.run(() => saveKnowledge(k.id, { title: k.title, content: k.content, category: k.category, sort_order: k.sort_order, is_active: !k.is_active }), tr("تم التحديث.", "Updated."))} className={ghost}>
                {k.is_active ? tr("إيقاف", "Disable") : tr("تفعيل", "Enable")}
              </button>
              <button onClick={() => void save.run(() => deleteKnowledge(k.id), tr("تم الحذف.", "Deleted."))} className={ghost} aria-label={tr("حذف", "Delete")}><Trash2 className="size-3.5" /></button>
            </div>
          </div>
        ))}
        {entries.length ? null : <p className="text-sm text-slate-400">{tr("لا توجد معلومات مضافة بعد.", "No entries yet.")}</p>}
      </div>
      <form onSubmit={(e) => void add(e)} className="mt-4 grid gap-3">
        <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder={tr("عنوان المعلومة", "Entry title")} className={input} />
        <textarea rows={3} value={content} onChange={(e) => setContent(e.target.value)} placeholder={tr("ما يجب أن يعرفه المساعد", "What the assistant should know")} className={area} />
        <FormStatus error={save.error} done={save.done} />
        <button type="submit" disabled={save.saving} className={`${ghost} justify-self-start`}><Plus className="size-3.5" />{tr("إضافة للمعرفة", "Add entry")}</button>
      </form>
    </section>
  );
}

function LimitsBox({ data, adminId, limits, reload }: { data: AdminData; adminId: string; limits: UserLimit[]; reload: () => void }) {
  const { tr } = usePrefs();
  const save = useSave(reload);
  const [userId, setUserId] = useState("");
  const [value, setValue] = useState("");
  const name = (id: string) => data.clients.find((c) => c.id === id)?.full_name || id.slice(0, 8);
  const add = async (e: FormEvent) => {
    e.preventDefault();
    const limit = parseLimit(value);
    if (!userId || limit === null) return;
    const ok = await save.run(() => saveUserLimit(adminId, { user_id: userId, daily_limit: limit, note: null }), tr("تم حفظ الحد.", "Limit saved."));
    if (ok) setValue("");
  };
  return (
    <section className={`${panel} p-5`}>
      <h2 className="text-base font-bold">{tr("حد يومي خاص لمستخدم", "Per-user daily limit")}</h2>
      <div className="mt-4 grid gap-2">
        {limits.map((l) => (
          <div key={l.user_id} className="flex items-center justify-between gap-3 rounded-xl border border-white/[0.06] bg-[#0b1130] p-3 text-sm">
            <span className="min-w-0 truncate">{name(l.user_id)}</span>
            <span className="flex shrink-0 items-center gap-3">
              <b>{l.daily_limit}</b>
              <button onClick={() => void save.run(() => removeUserLimit(l.user_id), tr("تم الحذف.", "Removed."))} className={ghost} aria-label={tr("حذف", "Remove")}><Trash2 className="size-3.5" /></button>
            </span>
          </div>
        ))}
        {limits.length ? null : <p className="text-sm text-slate-400">{tr("كل المستخدمين على الحد العام.", "Everyone uses the general limit.")}</p>}
      </div>
      <form onSubmit={(e) => void add(e)} className="mt-4 grid gap-3 sm:grid-cols-[minmax(0,1fr)_110px_auto]">
        <select value={userId} onChange={(e) => setUserId(e.target.value)} className={input} aria-label={tr("المستخدم", "User")}>
          <option value="">{tr("اختر مستخدمًا", "Choose a user")}</option>
          {data.clients.map((c) => <option key={c.id} value={c.id}>{c.full_name}</option>)}
        </select>
        <input dir="ltr" inputMode="numeric" value={value} onChange={(e) => setValue(e.target.value)} placeholder={tr("الحد", "Limit")} className={input} />
        <button type="submit" disabled={save.saving} className={`${ghost} h-11`}>{tr("حفظ", "Save")}</button>
      </form>
      <div className="mt-3"><FormStatus error={save.error} done={save.done} /></div>
    </section>
  );
}
