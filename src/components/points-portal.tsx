import { Check, Copy, ExternalLink, Gift, Lock, Sparkles, Ticket, Wallet as WalletIcon } from "lucide-react";
import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { usePrefs } from "@/lib/preferences";
import {
  claimDaily,
  claimProfile,
  EMPTY_WALLET,
  inviteLink,
  loadClientPoints,
  offerIsLive,
  offerPrice,
  orderPackage,
  orderStatus,
  pendingPoints,
  pointsError,
  quoteService,
  redeemCode,
  redeemService,
  RULE_LABELS,
  SERVICE_CATEGORIES,
  sourceLabel,
  submitTask,
  type ClientPoints,
  type PointsPackage,
  type PointsService,
  type PointsTask,
  type Quote,
} from "@/lib/points";
import { area, input, outline, primary } from "./portal-sections";
import { ActionStatus, chip, Empty, glass, num, Tabs, usePointsAction, useWhen } from "./points-shared";

type Tab = "earn" | "redeem" | "packages" | "codes" | "history" | "guide";
const TABS = [
  ["earn", { ar: "اجمع النقاط", en: "Earn points" }],
  ["redeem", { ar: "استبدل النقاط", en: "Redeem points" }],
  ["packages", { ar: "الباقات", en: "Packages" }],
  ["codes", { ar: "الأكواد", en: "Codes" }],
  ["history", { ar: "سجل المعاملات", en: "Transactions" }],
  ["guide", { ar: "كيف يعمل؟", en: "How it works" }],
] as const;

const cta = "inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-linear-to-l from-[#00E5FF] to-[#8B5CF6] px-5 text-sm font-bold text-[#070B18] disabled:opacity-60";

export function PointsSection({ userId, setActive }: { userId: string; setActive: (section: string) => void }) {
  const { tr, pick } = usePrefs();
  const [data, setData] = useState<ClientPoints | null>(null);
  const [failed, setFailed] = useState(false);
  const [tab, setTab] = useState<Tab>("earn");

  const reload = useCallback(() => {
    loadClientPoints(userId)
      .then((next) => {
        setData(next);
        setFailed(false);
      })
      .catch((cause: unknown) => {
        console.error("[points] failed to load", cause);
        setFailed(true);
      });
  }, [userId]);
  useEffect(reload, [reload]);
  const action = usePointsAction(reload);

  if (failed && !data)
    return (
      <section className={glass}>
        <p className="text-sm text-red-200">{tr("تعذّر تحميل بيانات النقاط.", "Could not load your points.")}</p>
        <button onClick={reload} className={`${outline} mt-4`}>
          {tr("إعادة المحاولة", "Retry")}
        </button>
      </section>
    );
  if (!data) return <p className="p-8 text-center text-sm text-slate-400">{tr("جارٍ تحميل النقاط...", "Loading your points...")}</p>;

  const wallet = data.wallet ?? EMPTY_WALLET;
  const name = data.settings ? pick({ ar: data.settings.name_ar, en: data.settings.name_en }) : "AT_POINT";
  const pending = pendingPoints(data.submissions, data.tasks, data.orders);
  const off = data.settings?.is_enabled === false;

  return (
    <div className="mx-auto grid max-w-[1500px] gap-5">
      <section className="relative overflow-hidden rounded-3xl border border-[#00E5FF]/20 bg-linear-to-bl from-[#12183a] via-[#0b1126] to-[#070B18] p-5 shadow-[0_0_60px_rgba(0,229,255,.08)] sm:p-7">
        <div className="pointer-events-none absolute -top-24 -end-16 size-64 rounded-full bg-[#8B5CF6]/25 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -start-16 size-64 rounded-full bg-[#00E5FF]/15 blur-3xl" />
        <div className="relative grid gap-6 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
          <div className="min-w-0">
            <p className="flex items-center gap-2 text-sm text-slate-300">
              <WalletIcon className="size-4 text-[#00E5FF]" /> {tr("رصيدك الحالي", "Your balance")}
            </p>
            <p className="mt-2 text-5xl font-black tracking-tight text-white sm:text-6xl" data-testid="points-balance">
              {num(wallet.balance)} <span className="text-lg font-bold text-[#00E5FF]">{name}</span>
            </p>
            <p className="mt-2 text-xs text-slate-400">Earn More. Build More. Get More.</p>
            {wallet.is_frozen ? (
              <p className="mt-3 inline-flex items-center gap-2 rounded-xl border border-amber-400/30 bg-amber-400/10 px-3 py-2 text-sm text-amber-200">
                <Lock className="size-4" /> {tr("المحفظة مجمّدة مؤقتًا", "Wallet frozen for now")}
                {wallet.frozen_reason ? `: ${wallet.frozen_reason}` : ""}
              </p>
            ) : null}
            {off ? <p className="mt-3 text-sm text-amber-200">{tr("نظام النقاط متوقف حاليًا من الإدارة.", "The points system is switched off by the team right now.")}</p> : null}
          </div>
          <div className="flex flex-wrap gap-3">
            <button onClick={() => setTab("earn")} className={cta}>
              <Sparkles className="size-4" /> {tr("احصل على نقاط", "Get points")}
            </button>
            <button onClick={() => setTab("redeem")} className="inline-flex h-11 items-center gap-2 rounded-xl border border-[#8B5CF6]/50 bg-[#8B5CF6]/15 px-5 text-sm font-bold">
              <Gift className="size-4" /> {tr("استبدل النقاط", "Redeem points")}
            </button>
          </div>
        </div>
        <dl className="relative mt-6 grid grid-cols-3 gap-3">
          {(
            [
              [tr("إجمالي المكتسب", "Total earned"), wallet.earned_total],
              [tr("إجمالي المستخدم", "Total used"), wallet.spent_total],
              [tr("نقاط معلّقة", "Pending points"), pending],
            ] as const
          ).map(([label, value]) => (
            <div key={label} className="rounded-2xl border border-white/[0.08] bg-white/[0.04] p-3 backdrop-blur-xl">
              <dt className="text-xs text-slate-400">{label}</dt>
              <dd className="mt-1 text-xl font-extrabold">{num(value)}</dd>
            </div>
          ))}
        </dl>
      </section>

      <Tabs tabs={TABS} active={tab} onChange={(next) => (action.clear(), setTab(next))} />
      <ActionStatus action={action} />

      {tab === "earn" ? <EarnTab data={data} action={action} setActive={setActive} /> : null}
      {tab === "redeem" ? <RedeemTab data={data} balance={wallet.balance} reload={reload} /> : null}
      {tab === "packages" ? <PackagesTab data={data} action={action} /> : null}
      {tab === "codes" ? <CodesTab data={data} action={action} name={name} /> : null}
      {tab === "history" ? <HistoryTab data={data} /> : null}
      {tab === "guide" ? <GuideTab data={data} name={name} /> : null}
    </div>
  );
}

type Action = ReturnType<typeof usePointsAction>;

function EarnTab({ data, action, setActive }: { data: ClientPoints; action: Action; setActive: (section: string) => void }) {
  const { tr, pick } = usePrefs();
  const [copied, setCopied] = useState(false);
  const rules = data.rules.filter((r) => r.is_enabled && r.points > 0);
  const has = (source: string) => data.transactions.some((t) => t.source === source);
  const gotPoints = (points: number) => ({ ar: `أُضيفت ${num(points)} نقطة إلى رصيدك.`, en: `${num(points)} points were added to your balance.` });
  const claim = (work: () => Promise<number>, already: { ar: string; en: string }) => action.run(async () => {
    const points = await work();
    return points > 0 ? gotPoints(points) : already;
  });
  const link = data.customerNumber !== null && typeof window !== "undefined" ? inviteLink(window.location.origin, data.customerNumber) : "";
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
    } catch (cause) {
      console.error("[points] copy failed", cause);
    }
  };

  return (
    <div className="grid gap-5">
      <section className={glass}>
        <h2 className="text-lg font-bold">{tr("المكافآت", "Rewards")}</h2>
        <div className="mt-4 space-y-3">
          {rules.length === 0 ? <Empty>{tr("لا توجد مكافآت مفعّلة حاليًا.", "No rewards are switched on right now.")}</Empty> : null}
          {rules.map((rule) => (
            <div key={rule.key} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-xl border border-white/[0.06] bg-[#0b1020] p-4">
              <div className="min-w-0">
                <h3 className="text-sm font-bold">{pick(RULE_LABELS[rule.key] ?? { ar: rule.key, en: rule.key })}</h3>
                <p className="mt-1 text-xs text-[#7df1ff]">+{num(rule.points)}</p>
                {rule.key === "referral_inviter" && link ? <p dir="ltr" className="mt-2 truncate text-xs text-slate-400">{link}</p> : null}
              </div>
              <div className="shrink-0">
                {rule.key === "daily_login" ? (
                  <button disabled={action.busy} onClick={() => void claim(claimDaily, { ar: "حصلت على مكافأة اليوم بالفعل.", en: "You already claimed today's reward." })} className={outline}>
                    {tr("استلم مكافأة اليوم", "Claim today's reward")}
                  </button>
                ) : rule.key === "profile_complete" ? (
                  has("profile_complete") ? (
                    <span className={`${chip} bg-emerald-400/10 text-emerald-200`}>{tr("تم", "Done")}</span>
                  ) : (
                    <div className="flex flex-wrap justify-end gap-2">
                      <button onClick={() => setActive("profile")} className={outline}>{tr("الملف الشخصي", "Profile")}</button>
                      <button disabled={action.busy} onClick={() => void claim(claimProfile, { ar: "حصلت على هذه المكافأة من قبل.", en: "You already received this reward." })} className={outline}>
                        {tr("استلم المكافأة", "Claim reward")}
                      </button>
                    </div>
                  )
                ) : rule.key === "referral_inviter" ? (
                  link ? (
                    <button onClick={() => void copy()} className={outline}>
                      {copied ? <Check className="size-4" /> : <Copy className="size-4" />}
                      {copied ? tr("تم النسخ", "Copied") : tr("نسخ رابط الدعوة", "Copy invite link")}
                    </button>
                  ) : null
                ) : rule.key === "signup" && has("signup") ? (
                  <span className={`${chip} bg-emerald-400/10 text-emerald-200`}>{tr("تم", "Done")}</span>
                ) : (
                  <span className={`${chip} bg-white/[0.05] text-slate-300`}>{tr("تُضاف تلقائيًا", "Added automatically")}</span>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className={glass}>
        <h2 className="text-lg font-bold">{tr("المهام", "Tasks")}</h2>
        <p className="mt-1 text-sm text-slate-400">{tr("نفّذ المهمة ثم أرسل ما يثبت ذلك. تُضاف النقاط بعد مراجعة الإدارة.", "Do the task, then send proof. Points are added after the team reviews it.")}</p>
        <div className="mt-4 grid gap-3 lg:grid-cols-2">
          {data.tasks.length === 0 ? <Empty>{tr("لا توجد مهام متاحة حاليًا.", "No tasks are available right now.")}</Empty> : null}
          {data.tasks.map((task) => (
            <TaskCard key={task.id} task={task} data={data} action={action} />
          ))}
        </div>
      </section>
    </div>
  );
}

function TaskCard({ task, data, action }: { task: PointsTask; data: ClientPoints; action: Action }) {
  const { tr, pick } = usePrefs();
  const [proof, setProof] = useState("");
  const mine = data.submissions.find((s) => s.task_id === task.id);
  const canSend = !mine || mine.status === "rejected";
  const send = (event: FormEvent) => {
    event.preventDefault();
    void action.run(() => submitTask(task.id, proof).then(() => setProof("")), { ar: "أُرسلت المهمة للمراجعة.", en: "Sent for review." });
  };
  return (
    <article className="rounded-xl border border-white/[0.06] bg-[#0b1020] p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="text-sm font-bold">{pick({ ar: task.title_ar, en: task.title_en ?? "" })}</h3>
          {task.platform ? <p className="mt-1 text-xs text-slate-400">{task.platform}</p> : null}
        </div>
        <span className={`${chip} bg-[#00E5FF]/10 text-[#7df1ff]`}>+{num(task.points)}</span>
      </div>
      {task.instructions_ar || task.instructions_en ? (
        <p className="mt-2 text-sm whitespace-pre-wrap text-slate-300">{pick({ ar: task.instructions_ar ?? "", en: task.instructions_en ?? "" })}</p>
      ) : null}
      {task.url ? (
        <a href={task.url} target="_blank" rel="noreferrer" className="mt-3 inline-flex items-center gap-1 text-xs text-[#7df1ff]">
          <ExternalLink className="size-3.5" /> {tr("فتح الرابط", "Open link")}
        </a>
      ) : null}
      {mine ? (
        <p className="mt-3 text-xs text-slate-300">
          {tr("الحالة", "Status")}: {pick(orderStatus(mine.status))}
          {mine.admin_note ? ` — ${mine.admin_note}` : ""}
        </p>
      ) : null}
      {canSend ? (
        <form onSubmit={send} className="mt-3 grid grid-cols-[minmax(0,1fr)_auto] gap-2">
          <input
            value={proof}
            onChange={(e) => setProof(e.target.value)}
            required
            minLength={2}
            maxLength={500}
            aria-label={tr("إثبات تنفيذ المهمة", "Proof of the task")}
            placeholder={tr("اسم حسابك أو رابط يثبت التنفيذ", "Your account name or a link as proof")}
            className={input}
          />
          <button disabled={action.busy} className={outline}>{tr("إرسال للمراجعة", "Send for review")}</button>
        </form>
      ) : null}
    </article>
  );
}

function RedeemTab({ data, balance, reload }: { data: ClientPoints; balance: number; reload: () => void }) {
  const { tr, pick } = usePrefs();
  const when = useWhen();
  const now = useMemo(() => Date.now(), [data]);
  const [chosen, setChosen] = useState<PointsService | null>(null);
  const liveOffers = data.offers.filter((o) => offerIsLive(o, now));
  const categories = Object.keys(SERVICE_CATEGORIES).filter((c) => data.services.some((s) => s.category === c));

  return (
    <div className="grid gap-5">
      {liveOffers.length ? (
        <section className={glass}>
          <h2 className="text-lg font-bold">{tr("العروض الحالية", "Current offers")}</h2>
          <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {liveOffers.map((offer) => (
              <article key={offer.id} className="overflow-hidden rounded-xl border border-[#8B5CF6]/30 bg-[#8B5CF6]/10">
                {offer.image_url ? <img src={offer.image_url} alt="" loading="lazy" className="h-32 w-full object-cover" /> : null}
                <div className="p-4">
                  <h3 className="text-sm font-bold">{pick({ ar: offer.title_ar, en: offer.title_en ?? "" })}</h3>
                  <p className="mt-1 text-lg font-extrabold text-[#c9b8ff]">
                    {offer.discount_type === "percent" ? `${offer.discount_value}%` : `-${num(offer.discount_value)}`}
                  </p>
                  {offer.description_ar || offer.description_en ? (
                    <p className="mt-1 text-sm text-slate-300">{pick({ ar: offer.description_ar ?? "", en: offer.description_en ?? "" })}</p>
                  ) : null}
                  {offer.ends_at ? <p className="mt-2 text-xs text-slate-400">{tr("ينتهي", "Ends")}: {when(offer.ends_at)}</p> : null}
                </div>
              </article>
            ))}
          </div>
        </section>
      ) : null}

      {chosen ? <RedeemPanel service={chosen} balance={balance} onClose={() => setChosen(null)} reload={reload} /> : null}

      {categories.length === 0 ? (
        <section className={glass}>
          <Empty>{tr("لا توجد خدمات متاحة للاستبدال بالنقاط حاليًا.", "No services can be ordered with points right now.")}</Empty>
        </section>
      ) : null}
      {categories.map((category) => (
        <section key={category} className={glass}>
          <h2 className="text-lg font-bold">{pick(SERVICE_CATEGORIES[category] ?? { ar: category, en: category })}</h2>
          <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {data.services
              .filter((s) => s.category === category)
              .map((service) => {
                const price = offerPrice(service, data.offers, now);
                return (
                  <article key={service.id} className="flex flex-col overflow-hidden rounded-xl border border-white/[0.06] bg-[#0b1020]">
                    {service.image_url ? <img src={service.image_url} alt="" loading="lazy" className="h-36 w-full object-cover" /> : null}
                    <div className="flex flex-1 flex-col p-4">
                      <h3 className="text-sm font-bold">{pick({ ar: service.title_ar, en: service.title_en ?? "" })}</h3>
                      {service.description_ar || service.description_en ? (
                        <p className="mt-2 text-sm whitespace-pre-wrap text-slate-300">{pick({ ar: service.description_ar ?? "", en: service.description_en ?? "" })}</p>
                      ) : null}
                      <p className="mt-3 text-lg font-extrabold text-[#7df1ff]">
                        {num(price.final)}{" "}
                        {price.final < service.points_price ? <s className="text-sm font-normal text-slate-500">{num(service.points_price)}</s> : null}
                        <span className="ms-1 text-xs font-normal text-slate-400">{tr("نقطة", "points")}</span>
                      </p>
                      <div className="mt-auto flex flex-wrap gap-2 pt-3">
                        <button onClick={() => setChosen(service)} className={outline}>{tr("اطلب بالنقاط", "Order with points")}</button>
                        {service.preview_url ? (
                          <a href={service.preview_url} target="_blank" rel="noreferrer" className={outline}>
                            <ExternalLink className="size-4" /> {tr("معاينة", "Preview")}
                          </a>
                        ) : null}
                      </div>
                    </div>
                  </article>
                );
              })}
          </div>
        </section>
      ))}

      <section className={glass}>
        <h2 className="text-lg font-bold">{tr("طلباتي بالنقاط", "My points orders")}</h2>
        <div className="mt-4 space-y-3">
          {data.redemptions.length === 0 ? <Empty>{tr("لم تطلب أي خدمة بالنقاط بعد.", "You have not ordered anything with points yet.")}</Empty> : null}
          {data.redemptions.map((r) => (
            <div key={r.id} className="rounded-xl border border-white/[0.06] bg-[#0b1020] p-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <h3 className="text-sm font-bold">{r.service_title}</h3>
                  <p className="mt-1 text-xs text-slate-400">#{r.order_number} · {num(r.points)} {tr("نقطة", "points")} · {when(r.created_at)}</p>
                </div>
                <span className={`${chip} bg-[#8B5CF6]/15 text-[#c9b8ff]`}>{pick(orderStatus(r.status))}</span>
              </div>
              {r.admin_note ? <p className="mt-2 text-sm text-slate-300">{r.admin_note}</p> : null}
              {r.delivery_url ? (
                <a href={r.delivery_url} target="_blank" rel="noreferrer" className="mt-2 inline-flex items-center gap-1 text-xs text-[#7df1ff]">
                  <ExternalLink className="size-3.5" /> {tr("فتح رابط الاستلام", "Open delivery link")}
                </a>
              ) : null}
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

function RedeemPanel({ service, balance, onClose, reload }: { service: PointsService; balance: number; onClose: () => void; reload: () => void }) {
  const { tr, pick } = usePrefs();
  const [details, setDetails] = useState("");
  const [code, setCode] = useState("");
  const [quote, setQuote] = useState<Quote | null>(null);
  const [quoteError, setQuoteError] = useState<string | null>(null);
  // One key per opened order: pressing confirm twice can never deduct twice.
  const [requestKey] = useState(() => crypto.randomUUID());
  const action = usePointsAction(reload);

  const check = useCallback(
    (withCode: string) => {
      setQuoteError(null);
      quoteService(service.id, withCode)
        .then(setQuote)
        .catch((cause: unknown) => {
          setQuote(null);
          setQuoteError(pick(pointsError(cause)));
        });
    },
    [pick, service.id],
  );
  useEffect(() => check(""), [service.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const available = quote?.balance ?? balance;
  const after = quote ? available - quote.final : null;
  const confirm = (event: FormEvent) => {
    event.preventDefault();
    if (!quote) return;
    void action.run(async () => {
      const result = await redeemService(service.id, details, quote.code_applied ? code : "", requestKey);
      return { ar: `تم تسجيل طلبك رقم ${result.order_number} وخصم ${num(result.points)} نقطة.`, en: `Order #${result.order_number} was placed and ${num(result.points)} points were deducted.` };
    });
  };

  return (
    <section className="rounded-2xl border border-[#00E5FF]/30 bg-[#0b1126] p-4 sm:p-6" aria-label={tr("تأكيد الطلب بالنقاط", "Confirm points order")}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <h2 className="text-lg font-bold">{tr("تأكيد الطلب", "Confirm order")}: {pick({ ar: service.title_ar, en: service.title_en ?? "" })}</h2>
        <button onClick={onClose} className={outline}>{tr("إغلاق", "Close")}</button>
      </div>
      {action.done ? (
        <div className="mt-4"><ActionStatus action={action} /></div>
      ) : (
        <form onSubmit={confirm} className="mt-4 grid gap-4">
          <label className="grid gap-2 text-sm">
            {tr("تفاصيل طلبك", "Your order details")}
            <textarea rows={4} value={details} onChange={(e) => setDetails(e.target.value)} maxLength={4000} className={area}
              placeholder={tr("نوع الموقع، الصفحات، المميزات، التصميم المطلوب وأي تفاصيل أخرى", "Site type, pages, features, design and any other details")} />
          </label>
          <div className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-2">
            <label className="grid gap-2 text-sm">
              {tr("كود خصم (اختياري)", "Discount code (optional)")}
              <input value={code} onChange={(e) => setCode(e.target.value)} dir="ltr" maxLength={40} className={input} />
            </label>
            <button type="button" onClick={() => check(code)} className={outline}>{tr("تطبيق", "Apply")}</button>
          </div>
          {quoteError ? <p role="alert" className="text-sm text-red-200">{quoteError}</p> : null}
          {quote ? (
            <dl className="grid gap-2 rounded-xl border border-white/[0.06] bg-[#070B18] p-4 text-sm">
              {(
                [
                  [tr("سعر الخدمة", "Service price"), num(quote.base)],
                  [tr("الخصم", "Discount"), quote.discount ? `-${num(quote.discount)}` : "0"],
                  [tr("النقاط المطلوبة", "Points needed"), num(quote.final)],
                  [tr("رصيدك الحالي", "Your balance"), num(available)],
                  [tr("الرصيد بعد العملية", "Balance after"), after !== null && after >= 0 ? num(after) : tr("الرصيد لا يكفي", "Not enough points")],
                ] as const
              ).map(([label, value]) => (
                <div key={label} className="flex items-center justify-between gap-3">
                  <dt className="text-slate-400">{label}</dt>
                  <dd className="font-bold">{value}</dd>
                </div>
              ))}
            </dl>
          ) : null}
          <p className="text-xs text-slate-400">{tr("تُخصم النقاط عند التأكيد، ويراجع الفريق الطلب قبل بدء التنفيذ. إذا رُفض الطلب تعود نقاطك.", "Points are deducted when you confirm, and the team reviews the order before starting. If it is rejected, your points come back.")}</p>
          <ActionStatus action={action} />
          <button disabled={action.busy || !quote || after === null || after < 0} className={`${cta} justify-self-start`}>
            {action.busy ? tr("جارٍ التنفيذ...", "Working...") : tr("تأكيد وخصم النقاط", "Confirm and deduct points")}
          </button>
        </form>
      )}
    </section>
  );
}

function PackagesTab({ data, action }: { data: ClientPoints; action: Action }) {
  const { tr, pick } = usePrefs();
  const when = useWhen();
  return (
    <div className="grid gap-5">
      <section className={glass}>
        <h2 className="text-lg font-bold">{tr("باقات النقاط", "Points packages")}</h2>
        <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {data.packages.length === 0 ? <Empty>{tr("لا توجد باقات متاحة حاليًا.", "No packages are available right now.")}</Empty> : null}
          {data.packages.map((pack) => (
            <PackageCard key={pack.id} pack={pack} action={action} />
          ))}
        </div>
      </section>
      {data.orders.length ? (
        <section className={glass}>
          <h2 className="text-lg font-bold">{tr("طلبات الباقات", "Package orders")}</h2>
          <div className="mt-4 space-y-3">
            {data.orders.map((o) => (
              <div key={o.id} className="flex flex-wrap items-start justify-between gap-2 rounded-xl border border-white/[0.06] bg-[#0b1020] p-4">
                <div className="min-w-0">
                  <h3 className="text-sm font-bold">{o.package_name}</h3>
                  <p className="mt-1 text-xs text-slate-400">#{o.order_number} · {num(o.points)} {tr("نقطة", "points")} · {when(o.created_at)}</p>
                  {o.admin_note ? <p className="mt-2 text-sm text-slate-300">{o.admin_note}</p> : null}
                </div>
                <span className={`${chip} bg-[#8B5CF6]/15 text-[#c9b8ff]`}>{pick(orderStatus(o.status))}</span>
              </div>
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}

function PackageCard({ pack, action }: { pack: PointsPackage; action: Action }) {
  const { tr, pick } = usePrefs();
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState("");
  const features = Array.isArray(pack.features) ? pack.features.filter((f): f is string => typeof f === "string") : [];
  const paid = pack.price !== null && pack.price > 0;
  const accent = pack.color && /^#[0-9a-f]{6}$/i.test(pack.color) ? pack.color : "#00E5FF";
  const send = (event: FormEvent) => {
    event.preventDefault();
    void action.run(() => orderPackage(pack.id, note).then(() => setOpen(false)), {
      ar: "أُرسل طلب الباقة. تُضاف النقاط بعد اعتماد الإدارة.",
      en: "Package order sent. Points are added once the team approves it.",
    });
  };
  return (
    <article className="flex flex-col rounded-xl border bg-[#0b1020] p-4" style={{ borderColor: `${accent}55` }}>
      <h3 className="text-base font-extrabold" style={{ color: accent }}>{pick({ ar: pack.name_ar, en: pack.name_en ?? "" })}</h3>
      <p className="mt-2 text-3xl font-black">
        {num(pack.points)} <span className="text-xs font-normal text-slate-400">{tr("نقطة", "points")}</span>
      </p>
      {pack.bonus_points > 0 ? <p className="mt-1 text-xs text-emerald-300">+{num(pack.bonus_points)} {tr("نقاط إضافية", "bonus points")}</p> : null}
      <p className="mt-2 text-sm text-slate-300">{paid ? `${num(pack.price ?? 0)} ${pack.currency}` : tr("مجانية", "Free")}</p>
      {features.length ? (
        <ul className="mt-3 space-y-1.5 text-sm text-slate-300">
          {features.map((f) => (
            <li key={f} className="flex gap-2"><Check className="mt-0.5 size-4 shrink-0" style={{ color: accent }} /> {f}</li>
          ))}
        </ul>
      ) : null}
      <div className="mt-auto pt-4">
        {open ? (
          <form onSubmit={send} className="grid gap-2">
            {paid ? (
              <label className="grid gap-2 text-sm">
                {tr("ملاحظة الدفع (رقم التحويل أو وسيلة الدفع)", "Payment note (transfer number or method)")}
                <input value={note} onChange={(e) => setNote(e.target.value)} maxLength={1000} className={input} />
              </label>
            ) : null}
            <div className="flex flex-wrap gap-2">
              <button disabled={action.busy} className={outline}>{tr("تأكيد الطلب", "Confirm order")}</button>
              <button type="button" onClick={() => setOpen(false)} className={outline}>{tr("إلغاء", "Cancel")}</button>
            </div>
          </form>
        ) : (
          <button onClick={() => setOpen(true)} className={outline}>{tr("اطلب الباقة", "Order package")}</button>
        )}
      </div>
    </article>
  );
}

function CodesTab({ data, action, name }: { data: ClientPoints; action: Action; name: string }) {
  const { tr } = usePrefs();
  const when = useWhen();
  const [code, setCode] = useState("");
  const send = (event: FormEvent) => {
    event.preventDefault();
    void action.run(async () => {
      const result = await redeemCode(code);
      setCode("");
      return { ar: `أُضيفت ${num(result.points)} نقطة إلى رصيدك.`, en: `${num(result.points)} points were added to your balance.` };
    });
  };
  return (
    <div className="grid gap-5">
      <section className={glass}>
        <h2 className="flex items-center gap-2 text-lg font-bold"><Ticket className="size-5 text-[#00E5FF]" /> {tr("استخدام كود", "Use a code")}</h2>
        <p className="mt-1 text-sm text-slate-400">{tr(`أدخل كود الشحن أو المكافأة لإضافة ${name} إلى رصيدك. أكواد الخصم تُدخل عند طلب خدمة بالنقاط.`, `Enter a top-up or bonus code to add ${name} to your balance. Discount codes are entered when ordering a service with points.`)}</p>
        <form onSubmit={send} className="mt-4 grid max-w-xl grid-cols-[minmax(0,1fr)_auto] gap-2">
          <input value={code} onChange={(e) => setCode(e.target.value)} required minLength={4} maxLength={40} dir="ltr" aria-label={tr("الكود", "Code")} className={input} />
          <button disabled={action.busy} className={cta}>{tr("تفعيل", "Redeem")}</button>
        </form>
      </section>
      {data.codeUses.length ? (
        <section className={glass}>
          <h2 className="text-lg font-bold">{tr("أكواد استخدمتها", "Codes you used")}</h2>
          <div className="mt-4 space-y-2">
            {data.codeUses.map((u) => (
              <div key={u.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/[0.06] bg-[#0b1020] p-3 text-sm">
                <bdi className="font-mono">{u.code}</bdi>
                <span className="text-slate-300">
                  {u.points_granted > 0 ? `+${num(u.points_granted)}` : `${tr("خصم", "Discount")} ${num(u.discount_points)}`} · {when(u.created_at)}
                </span>
              </div>
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}

function HistoryTab({ data }: { data: ClientPoints }) {
  const { tr, pick } = usePrefs();
  const when = useWhen();
  return (
    <section className={glass}>
      <h2 className="text-lg font-bold">{tr("سجل المعاملات", "Transactions")}</h2>
      <div className="mt-4 space-y-2">
        {data.transactions.length === 0 ? <Empty>{tr("لا توجد معاملات بعد.", "No transactions yet.")}</Empty> : null}
        {data.transactions.map((t) => (
          <div key={t.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-xl border border-white/[0.06] bg-[#0b1020] p-3">
            <div className="min-w-0">
              <h3 className="truncate text-sm font-bold">{pick(sourceLabel(t.source))}{t.reason ? ` — ${t.reason}` : ""}</h3>
              <p className="mt-1 text-xs text-slate-400">#{t.tx_number} · {when(t.created_at)} · {tr("الرصيد بعدها", "Balance after")}: {num(t.balance_after)}</p>
            </div>
            <span dir="ltr" className={`text-base font-extrabold ${t.points > 0 ? "text-emerald-300" : "text-red-300"}`}>
              {t.points > 0 ? "+" : ""}{num(t.points)}
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}

function GuideTab({ data, name }: { data: ClientPoints; name: string }) {
  const { tr, pick } = usePrefs();
  const steps = [
    tr(`اجمع ${name} من المكافآت والمهام والأكواد والباقات المتاحة في حسابك.`, `Collect ${name} from the rewards, tasks, codes and packages available in your account.`),
    tr("اختر خدمة من قسم «استبدل النقاط»، وسترى السعر ورصيدك والرصيد المتبقي قبل التأكيد.", "Pick a service under “Redeem points”; you see the price, your balance and what remains before you confirm."),
    tr("عند التأكيد تُخصم النقاط ويراجع الفريق طلبك، وإذا رُفض تعود نقاطك تلقائيًا.", "When you confirm, the points are deducted and the team reviews your order; if it is rejected your points return automatically."),
    tr("النقاط للاستخدام داخل المنصة فقط، وليست رصيدًا نقديًا قابلًا للسحب.", "Points are for use inside the platform only and cannot be withdrawn as cash."),
  ];
  const policy = data.settings ? pick({ ar: data.settings.policy_ar ?? "", en: data.settings.policy_en ?? "" }) : "";
  return (
    <section className={glass}>
      <h2 className="text-lg font-bold">{tr("كيف يعمل النظام؟", "How it works")}</h2>
      <ol className="mt-4 space-y-3">
        {steps.map((step, i) => (
          <li key={step} className="flex gap-3 text-sm text-slate-200">
            <span className="grid size-7 shrink-0 place-items-center rounded-full bg-[#00E5FF]/15 text-xs font-bold text-[#7df1ff]">{i + 1}</span>
            {step}
          </li>
        ))}
      </ol>
      {policy ? (
        <>
          <h3 className="mt-6 text-sm font-bold">{tr("سياسة الاستخدام", "Usage policy")}</h3>
          <p className="mt-2 text-sm whitespace-pre-wrap text-slate-300">{policy}</p>
        </>
      ) : null}
    </section>
  );
}
