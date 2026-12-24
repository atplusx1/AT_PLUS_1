import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, Minus, Timer } from "lucide-react";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { formatPrice, type Package } from "@/lib/content";
import { usePrefs } from "@/lib/preferences";
import { addonsQuery, countdownParts, livePrice, pricingQuery, type Accent, type LivePrice, type Offer, type Pricing } from "@/lib/pricing";
import { cn } from "@/lib/utils";

const NONE: Pricing = { offers: [], skew: 0 };

// The offer colours are the admin's choice per offer, so they are fixed pairs rather than theme tokens.
export const ACCENT_FILL: Record<Accent, string> = {
  violet: "bg-linear-to-l from-[#54bfff] to-[#7b61ff] text-white",
  cyan: "bg-linear-to-l from-[#22d3ee] to-[#3b82f6] text-white",
  amber: "bg-linear-to-l from-[#f59e0b] to-[#ef4444] text-white",
  rose: "bg-linear-to-l from-[#f43f5e] to-[#a855f7] text-white",
  emerald: "bg-linear-to-l from-[#10b981] to-[#06b6d4] text-white",
};
const ACCENT_LINE: Record<Accent, string> = {
  violet: "border-[#7b61ff] text-foreground",
  cyan: "border-[#22d3ee] text-foreground",
  amber: "border-[#f59e0b] text-foreground",
  rose: "border-[#f43f5e] text-foreground",
  emerald: "border-[#10b981] text-foreground",
};

/**
 * Live offers as the server reports them. The list is asked for again when the page opens (so the countdown follows the
 * server's clock, not this device's), every minute, and the moment a countdown reaches zero.
 */
export function usePricing() {
  const client = useQueryClient();
  const { data } = useQuery({ ...pricingQuery, refetchInterval: 60 * 1000 });
  const [ended, setEnded] = useState(false);
  const [, setTick] = useState(0);
  const refresh = useCallback(() => void client.invalidateQueries({ queryKey: pricingQuery.queryKey }), [client]);
  useEffect(refresh, [refresh]);
  const onOfferEnd = useCallback(() => {
    setEnded(true);
    setTick((n) => n + 1);
    refresh();
    window.setTimeout(refresh, 3000);
  }, [refresh]);
  const pricing = data ?? NONE;
  const priceOf = (pkg: Package): LivePrice => livePrice(pkg, pricing.offers, Date.now() + pricing.skew);
  return { pricing, priceOf, ended, onOfferEnd };
}

export function Countdown({ endsAt, skew, onEnd, tone = "plain" }: { endsAt: string; skew: number; onEnd: () => void; tone?: "plain" | "onFill" }) {
  const { tr } = usePrefs();
  const end = Date.parse(endsAt);
  // Empty until the browser takes over, so the server-rendered page and the first paint agree.
  const [left, setLeft] = useState<number | null>(null);
  const fired = useRef(false);
  useEffect(() => {
    fired.current = false;
    const tick = () => {
      const ms = end - (Date.now() + skew);
      setLeft(ms);
      if (ms <= 0 && !fired.current) {
        fired.current = true;
        onEnd();
      }
    };
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [end, skew, onEnd]);
  if (left === null || left <= 0) return null;
  const p = countdownParts(left);
  const cells: [number, string][] = [
    [p.days, tr("يوم", "days")],
    [p.hours, tr("ساعة", "hrs")],
    [p.minutes, tr("دقيقة", "min")],
    [p.seconds, tr("ثانية", "sec")],
  ];
  return (
    <div role="timer" aria-label={tr("الوقت المتبقي على نهاية العرض", "Time left until the offer ends")} className="flex gap-2" dir="ltr">
      {cells.map(([value, label]) => (
        <span
          key={label}
          className={cn(
            "grid min-w-13 place-items-center rounded-xl px-2 py-1.5",
            tone === "onFill" ? "bg-black/25 text-white" : "border border-border bg-background/60 text-foreground",
          )}
        >
          <span className="text-lg font-extrabold tabular-nums leading-tight">{String(value).padStart(2, "0")}</span>
          <span className={cn("text-[10px]", tone === "onFill" ? "text-white/80" : "text-muted-foreground")}>{label}</span>
        </span>
      ))}
    </div>
  );
}

export function OfferBanner({ offer, packages, skew, onEnd }: { offer: Offer; packages: Package[]; skew: number; onEnd: () => void }) {
  const { tr, pick, lang } = usePrefs();
  const now = Date.now() + skew;
  let best = 0;
  let currency: string | null = null;
  for (const pkg of packages) {
    const live = livePrice(pkg, [offer], now);
    if (live.offer && live.saved > best) {
      best = live.saved;
      currency = pkg.currency;
    }
  }
  if (best <= 0) return null;
  const filled = offer.style === "gradient";
  const timer = offer.endsAt && (offer.countdown === "banner" || offer.countdown === "both");
  return (
    <aside
      className={cn(
        "flex flex-col gap-5 rounded-3xl p-6 sm:p-8 lg:flex-row lg:items-center lg:justify-between",
        filled ? ACCENT_FILL[offer.accent] : cn("glass border-2", ACCENT_LINE[offer.accent]),
      )}
    >
      <div className="min-w-0">
        {offer.badge ? <span className="text-xs font-bold uppercase tracking-widest opacity-90">{pick(offer.badge)}</span> : null}
        {offer.title ? <h2 className="mt-1 text-2xl font-extrabold sm:text-3xl">{pick(offer.title)}</h2> : null}
        {offer.description ? <p className="mt-2 max-w-2xl text-sm leading-relaxed opacity-90">{pick(offer.description)}</p> : null}
        <p className="mt-3 text-sm font-bold">
          {tr("وفّر حتى ", "Save up to ")}
          <span dir="ltr">{formatPrice(best, currency, lang)}</span>
          {offer.remaining !== null ? <span className="ms-3 font-medium opacity-90">{tr(`المتاح بالعرض: ${offer.remaining} طلب`, `${offer.remaining} orders left at this price`)}</span> : null}
        </p>
      </div>
      {timer && offer.endsAt ? (
        <div className="shrink-0">
          <p className="mb-2 inline-flex items-center gap-2 text-sm font-bold">
            <Timer className="size-4" aria-hidden="true" /> {tr("ينتهي العرض خلال:", "Offer ends in:")}
          </p>
          <Countdown endsAt={offer.endsAt} skew={skew} onEnd={onEnd} tone={filled ? "onFill" : "plain"} />
        </div>
      ) : null}
    </aside>
  );
}

export function CompareTable({ packages, priceOf }: { packages: Package[]; priceOf: (pkg: Package) => LivePrice }) {
  const { tr, pick, lang } = usePrefs();
  const yes = <Check className="mx-auto size-4 text-success" aria-label={tr("نعم", "Yes")} />;
  const no = <Minus className="mx-auto size-4 text-muted-foreground" aria-label={tr("لا", "No")} />;
  const rows: [string, (pkg: Package) => ReactNode][] = [
    [
      tr("السعر", "Price"),
      (pkg) => {
        const live = priceOf(pkg);
        if (live.final === null) return tr("حسب عرض السعر", "By quote");
        return (
          <span dir="ltr" className="font-bold text-foreground">
            {pkg.priceFrom ? `${tr("من", "from")} ` : ""}
            {formatPrice(live.final, pkg.currency, lang)}
          </span>
        );
      },
    ],
    [tr("عدد الصفحات", "Pages"), (pkg) => (pkg.pages !== null ? tr(`حتى ${pkg.pages}`, `Up to ${pkg.pages}`) : tr("حسب المشروع", "Per project"))],
    [tr("مدة التنفيذ", "Delivery"), (pkg) => (pkg.delivery ? pick(pkg.delivery) : tr("حسب المشروع", "Per project"))],
    [tr("جولات التعديل", "Revision rounds"), (pkg) => (pkg.revisions !== null ? String(pkg.revisions) : tr("حسب الاتفاق", "As agreed"))],
    [tr("الدعم الفني", "Technical support"), (pkg) => (pkg.supportDays !== null ? tr(`${pkg.supportDays} يومًا`, `${pkg.supportDays} days`) : no)],
    [tr("الاستضافة ضمن السعر", "Hosting in the price"), (pkg) => (pkg.hosting ? yes : no)],
    [tr("الدومين ضمن السعر", "Domain in the price"), (pkg) => (pkg.domain ? yes : no)],
  ];
  return (
    <div className="glass overflow-x-auto rounded-3xl">
      <table className="w-full min-w-[720px] text-sm">
        <thead>
          <tr className="border-b border-border">
            <th scope="col" className="p-4 text-start font-bold text-muted-foreground">{tr("المقارنة", "Compare")}</th>
            {packages.map((pkg) => (
              <th key={pkg.id} scope="col" className={cn("p-4 text-center font-extrabold text-foreground", pkg.popular && "text-primary")} dir="auto">
                {pick(pkg.name)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map(([label, cell]) => (
            <tr key={label} className="border-b border-border last:border-0">
              <th scope="row" className="p-4 text-start font-medium text-muted-foreground">{label}</th>
              {packages.map((pkg) => (
                <td key={pkg.id} className="p-4 text-center text-foreground">{cell(pkg)}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function AddonsList() {
  const { tr, pick, lang } = usePrefs();
  const { data } = useQuery(addonsQuery);
  if (!data || data.length === 0) return null;
  return (
    <div>
      <h2 className="text-2xl font-extrabold text-foreground">{tr("خدمات إضافية بأسعار منفصلة", "Add-on services, priced separately")}</h2>
      <p className="mt-2 text-sm text-muted-foreground">{tr("أضف ما تحتاجه إلى أي باقة عند الطلب.", "Add what you need to any package when you order.")}</p>
      <ul className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {data.map((a) => (
          <li key={a.id} className="glass grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-2xl p-4 text-sm">
            <span className="min-w-0 font-medium text-foreground">{pick(a.title)}</span>
            <span className="shrink-0 font-bold text-primary">
              {a.priceFrom ? `${tr("من", "from")} ` : ""}
              <span dir="ltr">{formatPrice(a.price, a.currency, lang)}</span>
            </span>
          </li>
        ))}
      </ul>
      <p className="mt-4 text-xs text-muted-foreground">
        {tr("الأسعار لا تشمل رسوم الأطراف الخارجية أو الاشتراكات التي يفرضها مزود الخدمة.", "Prices do not include third-party fees or subscriptions charged by the service provider.")}
      </p>
    </div>
  );
}
