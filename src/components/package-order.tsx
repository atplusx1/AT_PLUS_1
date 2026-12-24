import { useQuery } from "@tanstack/react-query";
import { Check, Coins, Wallet } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { afterDiscount, formatPrice, packagesQuery, payOptions, type Package } from "@/lib/content";
import { addonsQuery, type Addon, type LivePrice } from "@/lib/pricing";
import { usePrefs } from "@/lib/preferences";
import { loadMyBalance, orderWebsitePackage } from "@/lib/referrals";
import { area, card, outline, primary } from "./portal-sections";
import { ActionStatus, chip, Empty, num, usePointsAction } from "./points-shared";
import { Countdown, usePricing } from "./pricing-offers";

/** The customer picks a website package; the order opens a project request, and points are taken by the database only. */
export function PackageOrderSection({ userId, onOrdered }: { userId: string; onOrdered: () => void }) {
  const { tr } = usePrefs();
  const { data: packages, isError, isPending } = useQuery(packagesQuery);
  const { data: addons } = useQuery(addonsQuery);
  const { pricing, priceOf, ended, onOfferEnd } = usePricing();
  const [balance, setBalance] = useState<number | null>(null);
  const loadBalance = () => {
    loadMyBalance(userId)
      .then(setBalance)
      .catch((cause: unknown) => console.warn("[packages] balance unavailable", cause));
  };
  useEffect(loadBalance, [userId]);
  const action = usePointsAction(() => {
    loadBalance();
    onOrdered();
  });
  const [open, setOpen] = useState<string | null>(null);

  return (
    <div className="mx-auto grid max-w-[1500px] gap-5">
      <section className={card}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold">{tr("باقات المواقع", "Website packages")}</h2>
            <p className="mt-1 text-sm text-slate-400">{tr("اختر الباقة المناسبة. بعد التأكيد يُفتح لك طلب مشروع ويتواصل معك الفريق.", "Choose the package that suits you. After you confirm, a project request is opened and the team contacts you.")}</p>
          </div>
          {balance !== null ? (
            <span className={`${chip} inline-flex items-center gap-2 bg-[#64d9ff]/10 text-[#86e2ff]`}>
              <Wallet className="size-4" /> {tr("رصيدك:", "Your balance:")} <span dir="ltr">{num(balance)}</span>
            </span>
          ) : null}
        </div>
        <div className="mt-3"><ActionStatus action={action} /></div>
      </section>
      {ended ? <Empty>{tr("انتهى العرض، والأسعار المعروضة الآن هي الأسعار الحالية.", "The offer has ended. The prices shown now are the current prices.")}</Empty> : null}
      {isPending ? <Empty>{tr("جارٍ التحميل...", "Loading...")}</Empty> : null}
      {isError ? <Empty>{tr("تعذّر تحميل الباقات.", "Could not load the packages.")}</Empty> : null}
      {packages && packages.length === 0 ? <Empty>{tr("لا توجد باقات متاحة حاليًا.", "No packages are available right now.")}</Empty> : null}
      <div className="grid gap-4 lg:grid-cols-2">
        {(packages ?? []).map((pkg) => (
          <OrderCard key={pkg.id} pkg={pkg} live={priceOf(pkg)} skew={pricing.skew} onOfferEnd={onOfferEnd} addons={addons ?? []} balance={balance} action={action} open={open === pkg.id} onToggle={() => setOpen(open === pkg.id ? null : pkg.id)} />
        ))}
      </div>
    </div>
  );
}

function OrderCard({ pkg, live, skew, onOfferEnd, addons, balance, action, open, onToggle }: { pkg: Package; live: LivePrice; skew: number; onOfferEnd: () => void; addons: Addon[]; balance: number | null; action: ReturnType<typeof usePointsAction>; open: boolean; onToggle: () => void }) {
  const { tr, pick, lang } = usePrefs();
  const options = payOptions(pkg);
  const [pay, setPay] = useState<"cash" | "points">(options[0] ?? "cash");
  const [details, setDetails] = useState("");
  const [picked, setPicked] = useState<string[]>([]);
  // One key per opened form, so a double click or a retry never creates two orders or takes points twice.
  const key = useRef("");
  useEffect(() => {
    if (open) key.current = crypto.randomUUID();
  }, [open]);
  const points = pkg.pointsPrice !== null ? afterDiscount(pkg.pointsPrice, pkg.discountPercent, "points") : null;
  const money = live.final;
  const short = pay === "points" && points !== null && balance !== null && balance < points;

  const submit = async () => {
    const ok = await action.run(async () => {
      const result = await orderWebsitePackage(pkg.id, pay, details, key.current, money, picked);
      return {
        ar: `تم إرسال طلب الباقة برقم ${result.request_number}.${result.points > 0 ? ` خُصمت ${num(result.points)} نقطة.` : ""} تجده في «طلباتي».`,
        en: `Your package order was sent as ${result.request_number}.${result.points > 0 ? ` ${num(result.points)} points were taken.` : ""} Find it under My requests.`,
      };
    });
    if (ok) {
      setDetails("");
      setPicked([]);
      onToggle();
    }
  };

  return (
    <article className={`${card} mx-0 flex flex-col`}>
      {pkg.tagline ? <span className="text-xs font-bold text-[#86e2ff]">{pick(pkg.tagline)}</span> : null}
      <h3 className="mt-1 text-lg font-extrabold" dir="auto">{pick(pkg.name)}</h3>
      <p className="mt-1 text-sm text-slate-400">{pick(pkg.description)}</p>
      <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
        {options.includes("cash") ? (
          <span className={`${chip} bg-white/[0.06] font-bold`}>
            {money !== null ? (
              <>
                {pkg.priceFrom ? `${tr("يبدأ من", "from")} ` : ""}
                <span dir="ltr">{formatPrice(money, pkg.currency, lang)}</span>
              </>
            ) : tr("حسب عرض السعر", "By quote")}
          </span>
        ) : null}
        {options.includes("cash") && live.saved > 0 && live.regular !== null ? (
          <span className="text-xs text-slate-500 line-through" dir="ltr">{formatPrice(live.regular, pkg.currency, lang)}</span>
        ) : null}
        {options.includes("points") && points !== null ? (
          <span className={`${chip} inline-flex items-center gap-1 bg-[#8B5CF6]/15 text-[#c9b8ff]`}><Coins className="size-3.5" /> <span dir="ltr">{num(points)}</span> {tr("نقطة", "pts")}</span>
        ) : null}
        {live.percent > 0 ? <span className={`${chip} bg-emerald-400/10 text-emerald-200`}>{tr(`خصم ${live.percent}%`, `${live.percent}% off`)}</span> : null}
        {pkg.delivery ? <span className={`${chip} bg-white/[0.06]`}>{pick(pkg.delivery)}</span> : null}
      </div>
      {live.offer?.endsAt && live.offer.countdown !== "off" && options.includes("cash") ? (
        <div className="mt-3">
          <span className="mb-1.5 block text-xs text-slate-400">{tr("ينتهي العرض خلال:", "Offer ends in:")}</span>
          <Countdown endsAt={live.offer.endsAt} skew={skew} onEnd={onOfferEnd} tone="onFill" />
        </div>
      ) : null}
      <ul className="mt-4 grid flex-1 content-start gap-2">
        {pkg.features.map((f, i) => (
          <li key={i} className="flex items-start gap-2 text-sm text-slate-200">
            <Check className="mt-0.5 size-4 shrink-0 text-emerald-300" aria-hidden="true" /> <span>{pick(f)}</span>
          </li>
        ))}
      </ul>
      {open ? (
        <div className="mt-4 grid gap-3 rounded-xl border border-white/[0.06] bg-[#0d1120] p-4">
          {options.length > 1 ? (
            <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={tr("طريقة الدفع", "Payment method")}>
              {options.map((o) => (
                <button key={o} type="button" role="radio" aria-checked={pay === o} onClick={() => setPay(o)} className={`h-10 rounded-xl border px-4 text-sm ${pay === o ? "border-[#64d9ff]/40 bg-[#64d9ff]/10 text-[#86e2ff]" : "border-white/10 text-slate-300"}`}>
                  {o === "cash" ? tr("الدفع بالنقود", "Pay with money") : tr("الدفع بالنقاط", "Pay with points")}
                </button>
              ))}
            </div>
          ) : null}
          {addons.length ? (
            <fieldset className="grid gap-2 text-sm">
              <legend className="mb-2">{tr("خدمات إضافية (اختياري)", "Add-on services (optional)")}</legend>
              {addons.map((a) => (
                <label key={a.id} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-lg border border-white/[0.06] px-3 py-2">
                  <input
                    type="checkbox"
                    className="size-4"
                    checked={picked.includes(a.id)}
                    onChange={(e) => setPicked((list) => (e.target.checked ? [...list, a.id] : list.filter((id) => id !== a.id)))}
                  />
                  <span className="min-w-0">{pick(a.title)}</span>
                  <span className="shrink-0 text-xs text-[#86e2ff]">
                    {a.priceFrom ? `${tr("من", "from")} ` : ""}
                    <span dir="ltr">{formatPrice(a.price, a.currency, lang)}</span>
                  </span>
                </label>
              ))}
            </fieldset>
          ) : null}
          <label className="grid gap-2 text-sm">
            {tr("تفاصيل مشروعك (اختياري)", "Your project details (optional)")}
            <textarea rows={3} maxLength={3000} value={details} onChange={(e) => setDetails(e.target.value)} className={area} />
          </label>
          <p className="text-xs text-slate-400">
            {pay === "points" && points !== null
              ? tr(`سيُخصم ${num(points)} نقطة من رصيدك الآن، وتُعاد إليك إذا رُفض الطلب.`, `${num(points)} points will be taken from your balance now, and returned if the request is rejected.`)
              : money !== null
                ? tr(`سعر الباقة عند التأكيد: ${formatPrice(money, pkg.currency, lang)}${picked.length ? " + الخدمات الإضافية المختارة" : ""}. لن يُخصم شيء الآن؛ يراجع الفريق طلبك ويرسل لك تفاصيل الدفع.`, `Package price on confirming: ${formatPrice(money, pkg.currency, lang)}${picked.length ? " + the chosen add-ons" : ""}. Nothing is charged now; the team reviews your order and sends you the payment details.`)
                : tr("لن يُخصم شيء الآن. يراجع الفريق طلبك ويرسل لك تفاصيل الدفع.", "Nothing is charged now. The team reviews your order and sends you the payment details.")}
          </p>
          {short ? <p role="alert" className="text-xs text-red-200">{tr("رصيد النقاط لا يكفي لهذه الباقة.", "You do not have enough points for this package.")}</p> : null}
          <div className="flex flex-wrap gap-2">
            <button type="button" disabled={action.busy || short} onClick={() => void submit()} className={primary}>
              {action.busy ? tr("جارٍ الإرسال...", "Sending...") : tr("تأكيد الطلب", "Confirm order")}
            </button>
            <button type="button" onClick={onToggle} className={outline}>{tr("إلغاء", "Cancel")}</button>
          </div>
        </div>
      ) : options.length ? (
        <button type="button" onClick={onToggle} className={`${primary} mt-4`}>{tr("اطلب هذه الباقة", "Order this package")}</button>
      ) : null}
    </article>
  );
}
