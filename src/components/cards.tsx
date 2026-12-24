import { Link } from "@tanstack/react-router";
import { ArrowLeft, ArrowUpRight, Check, Clock, Sparkles, Star, X } from "lucide-react";
import { afterDiscount, categoryLabel, formatPrice, type Package, type PortfolioItem, type Review, type Service } from "@/lib/content";
import { usePrefs } from "@/lib/preferences";
import type { LivePrice } from "@/lib/pricing";
import { cn } from "@/lib/utils";
import { Icon } from "./icon";
import { ACCENT_FILL, Countdown } from "./pricing-offers";
import { btn } from "./ui-kit";

const cardBase =
  "glass gradient-border group relative flex h-full flex-col rounded-3xl p-6 transition-all duration-300 hover:-translate-y-1 hover:shadow-glow";

export function ServiceCard({ service }: { service: Service }) {
  const { tr, pick } = usePrefs();
  return (
    <Link to="/services/$slug" params={{ slug: service.slug }} className={cardBase}>
      <span className="inline-flex size-12 items-center justify-center rounded-2xl bg-primary/10 text-primary transition-colors group-hover:bg-cta-gradient group-hover:text-on-brand">
        <Icon name={service.icon} className="size-6" />
      </span>
      {service.category ? (
        <span className="mt-4 text-xs font-semibold text-brand-violet dark:text-brand-cyan">
          {pick(categoryLabel(service.category))}
        </span>
      ) : null}
      <h3 className="mt-1.5 text-lg font-bold text-foreground">{pick(service.title)}</h3>
      <p className="mt-2 flex-1 text-sm leading-relaxed text-muted-foreground">{pick(service.summary)}</p>
      <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-primary">
        {tr("تفاصيل الخدمة", "Service details")}
        <ArrowLeft className="size-4 transition-transform group-hover:-translate-x-1 ltr:rotate-180 ltr:group-hover:translate-x-1" aria-hidden="true" />
      </span>
    </Link>
  );
}

const COVERS = [
  "from-brand-sky/50 via-brand-violet/30 to-brand-navy",
  "from-brand-violet/55 via-brand-sky/25 to-brand-navy",
  "from-brand-cyan/50 via-brand-sky/30 to-brand-navy",
  "from-brand-violet/45 via-brand-cyan/30 to-brand-navy",
];

export function PortfolioCard({ item, index }: { item: PortfolioItem; index: number }) {
  const { tr, pick } = usePrefs();
  const title = pick(item.title);
  const cover = COVERS[index % COVERS.length] ?? "";
  return (
    <article className={cn(cardBase, "overflow-hidden p-0")}>
      <div className="relative aspect-[16/10] overflow-hidden">
        {item.image ? (
          <img
            src={item.image}
            alt={title}
            loading="lazy"
            decoding="async"
            width={640}
            height={400}
            className="size-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          <div className={cn("flex size-full items-center justify-center bg-linear-to-br", cover)} aria-hidden="true">
            <div className="w-3/4 rounded-xl border border-on-brand/20 bg-brand-navy/60 p-3 shadow-2xl backdrop-blur transition-transform duration-500 group-hover:scale-105">
              <div className="flex gap-1.5">
                <span className="size-2 rounded-full bg-on-brand/40" />
                <span className="size-2 rounded-full bg-on-brand/40" />
                <span className="size-2 rounded-full bg-on-brand/40" />
              </div>
              <div className="mt-3 h-2.5 w-2/3 rounded-full bg-on-brand/70" />
              <div className="mt-2 h-2 w-full rounded-full bg-on-brand/25" />
              <div className="mt-1.5 h-2 w-4/5 rounded-full bg-on-brand/25" />
              <div className="mt-3 grid grid-cols-3 gap-2">
                <span className="h-8 rounded-md bg-brand-sky/50" />
                <span className="h-8 rounded-md bg-brand-violet/50" />
                <span className="h-8 rounded-md bg-brand-cyan/50" />
              </div>
            </div>
          </div>
        )}
        {item.category ? (
          <span className="absolute start-4 top-4 rounded-full border border-border bg-background/80 px-3 py-1 text-xs font-semibold text-foreground backdrop-blur">
            {pick(categoryLabel(item.category))}
          </span>
        ) : null}
      </div>
      <div className="flex flex-1 flex-col p-6">
        <h3 className="text-lg font-bold text-foreground">{title}</h3>
        <p className="mt-2 flex-1 text-sm leading-relaxed text-muted-foreground">{pick(item.description)}</p>
        {item.tags.length > 0 ? (
          <ul className="mt-4 flex flex-wrap gap-2" dir="ltr">
            {item.tags.slice(0, 4).map((tag) => (
              <li key={tag} className="rounded-full bg-secondary px-2.5 py-1 text-xs text-muted-foreground">
                {tag}
              </li>
            ))}
          </ul>
        ) : null}
        {item.url ? (
          <a
            href={item.url}
            target="_blank"
            rel="noreferrer noopener"
            className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
          >
            {tr("زيارة المشروع", "Visit project")}
            <ArrowUpRight className="size-4 rtl:-scale-x-100" aria-hidden="true" />
          </a>
        ) : null}
      </div>
    </article>
  );
}

export function ReviewCard({ review }: { review: Review }) {
  const { tr, pick } = usePrefs();
  return (
    <figure className={cn(cardBase, "hover:translate-y-0")}>
      <div className="flex gap-1" role="img" aria-label={tr(`${review.rating} من 5 نجوم`, `${review.rating} out of 5 stars`)}>
        {[1, 2, 3, 4, 5].map((n) => (
          <Star
            key={n}
            className={cn("size-4", n <= review.rating ? "fill-star text-star" : "text-muted-foreground/40")}
            aria-hidden="true"
          />
        ))}
      </div>
      <blockquote className="mt-4 flex-1 text-sm leading-loose text-foreground">“{pick(review.comment)}”</blockquote>
      <figcaption className="mt-5 flex items-center gap-3">
        <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-cta-gradient text-sm font-bold text-on-brand">
          {(review.name.trim() || tr("عميل", "Client")).charAt(0).toUpperCase()}
        </span>
        <span className="min-w-0">
          <span className="block truncate text-sm font-bold text-foreground">{review.name.trim() || tr("عميل", "Client")}</span>
          {review.role ? <span className="block truncate text-xs text-muted-foreground">{pick(review.role)}</span> : null}
        </span>
      </figcaption>
    </figure>
  );
}

export function PackageCard({ pkg, live, skew, onOfferEnd }: { pkg: Package; live: LivePrice; skew: number; onOfferEnd: () => void }) {
  const { tr, pick, lang } = usePrefs();
  const name = pick(pkg.name);
  const off = pkg.discountPercent;
  const showMoney = pkg.paymentMode !== "points" && live.final !== null;
  const showPoints = pkg.paymentMode !== "cash" && pkg.pointsPrice !== null;
  const offer = showMoney ? live.offer : null;
  const badge = pkg.badge ? pick(pkg.badge) : pkg.popular ? tr("الباقة المميزة", "Featured") : null;
  const meta = [
    pkg.pages !== null ? tr(`عدد الصفحات: ${pkg.pages}`, `Pages: ${pkg.pages}`) : null,
    pkg.revisions !== null ? tr(`جولات التعديل: ${pkg.revisions}`, `Revision rounds: ${pkg.revisions}`) : null,
    pkg.supportDays !== null ? tr(`دعم فني ${pkg.supportDays} يومًا`, `${pkg.supportDays} days support`) : null,
    pkg.hosting ? tr("تشمل الاستضافة", "Hosting included") : null,
    pkg.domain ? tr("تشمل الدومين", "Domain included") : null,
  ].filter((m): m is string => m !== null);
  return (
    <article
      className={cn(
        cardBase,
        "hover:translate-y-0",
        pkg.popular && "border-primary/60 shadow-glow lg:-translate-y-3 lg:hover:-translate-y-3",
      )}
    >
      {badge ? (
        <span className="absolute -top-3 start-6 rounded-full bg-cta-gradient px-3 py-1 text-xs font-bold text-on-brand">{badge}</span>
      ) : null}
      {pkg.imageUrl ? (
        <img src={pkg.imageUrl} alt="" loading="lazy" className="mb-4 aspect-[16/9] w-full rounded-2xl object-cover" />
      ) : null}
      {pkg.tagline ? (
        <span className="text-xs font-bold uppercase tracking-wide text-primary">{pick(pkg.tagline)}</span>
      ) : null}
      <h3 className="mt-1 text-xl font-extrabold text-foreground" dir="auto">
        {name}
      </h3>
      <p className="mt-2 min-h-10 text-sm leading-relaxed text-muted-foreground">{pick(pkg.description)}</p>
      <div className="mt-5 border-y border-border py-5">
        {showMoney && live.percent > 0 ? (
          <div className="mb-2 flex flex-wrap items-center gap-2">
            {offer?.badge ? (
              <span className={cn("rounded-full px-2.5 py-1 text-xs font-bold", ACCENT_FILL[offer.accent])}>{pick(offer.badge)}</span>
            ) : null}
            <span className="rounded-full bg-success/15 px-2.5 py-1 text-xs font-bold text-success">
              {tr(`خصم ${live.percent}%`, `${live.percent}% off`)}
            </span>
          </div>
        ) : null}
        {showMoney && live.final !== null && live.regular !== null ? (
          <>
            {pkg.priceFrom ? <span className="block text-xs text-muted-foreground">{tr("يبدأ من", "Starting from")}</span> : null}
            <span className="mt-1 block text-4xl font-extrabold tracking-tight text-foreground" dir="ltr">
              {formatPrice(live.final, pkg.currency, lang)}
            </span>
            {live.saved > 0 ? (
              <>
                <span className="block text-sm text-muted-foreground line-through" dir="ltr">
                  {formatPrice(live.regular, pkg.currency, lang)}
                </span>
                <span className="mt-1 block text-xs font-bold text-success">
                  {tr("وفّر ", "Save ")}
                  <span dir="ltr">{formatPrice(live.saved, pkg.currency, lang)}</span>
                </span>
              </>
            ) : null}
            {offer && offer.remaining !== null ? (
              <span className="mt-1 block text-xs text-muted-foreground">
                {tr(`المتاح بسعر العرض: ${offer.remaining} طلب`, `${offer.remaining} orders left at this price`)}
              </span>
            ) : null}
            {offer?.endsAt && (offer.countdown === "cards" || offer.countdown === "both") ? (
              <div className="mt-3">
                <span className="mb-1.5 block text-xs font-medium text-muted-foreground">{tr("ينتهي العرض خلال:", "Offer ends in:")}</span>
                <Countdown endsAt={offer.endsAt} skew={skew} onEnd={onOfferEnd} />
              </div>
            ) : null}
          </>
        ) : null}
        {showPoints && pkg.pointsPrice !== null ? (
          <span className={cn("block font-bold text-primary", showMoney ? "mt-2 text-sm" : "text-3xl")}>
            {showMoney ? tr("أو ", "or ") : ""}
            <span dir="ltr">{afterDiscount(pkg.pointsPrice, off, "points").toLocaleString("en-US")}</span> {tr("نقطة AT_POINT", "AT_POINT")}
          </span>
        ) : null}
        {!showMoney && !showPoints ? (
          <>
            <span className="block text-xs text-muted-foreground">{tr("السعر", "Price")}</span>
            <span className="mt-1 block text-2xl font-extrabold text-gradient">{tr("حسب عرض السعر", "By quote")}</span>
            <span className="mt-1 block text-xs text-muted-foreground">
              {tr("يُحدد بعد مراجعة المتطلبات", "Set after reviewing your requirements")}
            </span>
          </>
        ) : null}
      </div>
      {pkg.delivery ? (
        <p className="mt-4 inline-flex items-center gap-2 text-xs font-medium text-muted-foreground">
          <Clock className="size-4 text-primary" aria-hidden="true" />
          {tr("مدة التنفيذ التقديرية:", "Estimated delivery:")} {pick(pkg.delivery)}
        </p>
      ) : null}
      {meta.length ? (
        <ul className="mt-3 flex flex-wrap gap-2">
          {meta.map((m) => (
            <li key={m} className="rounded-full border border-border px-2.5 py-1 text-xs text-muted-foreground">
              {m}
            </li>
          ))}
        </ul>
      ) : null}
      <ul className="mt-4 grid flex-1 content-start gap-3">
        {pkg.features.map((f, i) => {
          const key = pkg.featureKey[i] === true;
          return (
            <li key={i} className={cn("flex items-start gap-2.5 text-sm text-foreground", key && "font-bold")}>
              {key ? (
                <Sparkles className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
              ) : (
                <Check className="mt-0.5 size-4 shrink-0 text-success" aria-hidden="true" />
              )}
              <span>{pick(f)}</span>
            </li>
          );
        })}
      </ul>
      {pkg.notIncluded.length ? (
        <div className="mt-4 border-t border-border pt-4">
          <p className="text-xs font-bold text-muted-foreground">{tr("لا يشمل السعر:", "Not included in the price:")}</p>
          <ul className="mt-2 grid gap-1.5">
            {pkg.notIncluded.map((f, i) => (
              <li key={i} className="flex items-start gap-2 text-xs text-muted-foreground">
                <X className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
                <span>{pick(f)}</span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      <Link to="/account" search={{ section: "packages" }} className={btn(pkg.popular ? "primary" : "outline", "md", "mt-6 w-full")}>
        {pkg.cta ? pick(pkg.cta) : showMoney || showPoints ? tr("اطلب هذه الباقة", "Choose this plan") : tr("اطلب عرض سعر", "Request a quote")}
      </Link>
    </article>
  );
}
