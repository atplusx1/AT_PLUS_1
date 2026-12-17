import { Link } from "@tanstack/react-router";
import { ArrowLeft, ArrowUpRight, Check, Clock, Star } from "lucide-react";
import { categoryLabel, formatPrice, type Package, type PortfolioItem, type Review, type Service } from "@/lib/content";
import { usePrefs } from "@/lib/preferences";
import { cn } from "@/lib/utils";
import { Icon } from "./icon";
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

export function PackageCard({ pkg }: { pkg: Package }) {
  const { tr, pick, lang } = usePrefs();
  const name = pick(pkg.name);
  return (
    <article
      className={cn(
        cardBase,
        "hover:translate-y-0",
        pkg.popular && "border-primary/60 shadow-glow lg:-translate-y-3 lg:hover:-translate-y-3",
      )}
    >
      {pkg.popular ? (
        <span className="absolute -top-3 start-6 rounded-full bg-cta-gradient px-3 py-1 text-xs font-bold text-on-brand">
          {tr("الأكثر طلبًا", "Most popular")}
        </span>
      ) : null}
      <h3 className="text-xl font-extrabold text-foreground" dir="auto">
        {name}
      </h3>
      <p className="mt-2 min-h-10 text-sm leading-relaxed text-muted-foreground">{pick(pkg.description)}</p>
      <div className="mt-5 border-y border-border py-5">
        {pkg.price !== null ? (
          <>
            <span className="block text-xs text-muted-foreground">{tr("يبدأ من", "Starting from")}</span>
            <span className="mt-1 block text-4xl font-extrabold tracking-tight text-foreground" dir="ltr">
              {formatPrice(pkg.price, pkg.currency, lang)}
            </span>
          </>
        ) : (
          <>
            <span className="block text-xs text-muted-foreground">{tr("السعر", "Price")}</span>
            <span className="mt-1 block text-2xl font-extrabold text-gradient">{tr("حسب عرض السعر", "By quote")}</span>
            <span className="mt-1 block text-xs text-muted-foreground">
              {tr("يُحدد بعد مراجعة المتطلبات", "Set after reviewing your requirements")}
            </span>
          </>
        )}
      </div>
      {pkg.delivery ? (
        <p className="mt-4 inline-flex items-center gap-2 text-xs font-medium text-muted-foreground">
          <Clock className="size-4 text-primary" aria-hidden="true" />
          {tr("مدة التسليم:", "Delivery:")} {pick(pkg.delivery)}
        </p>
      ) : null}
      <ul className="mt-4 grid flex-1 content-start gap-3">
        {pkg.features.map((f, i) => (
          <li key={i} className="flex items-start gap-2.5 text-sm text-foreground">
            <Check className="mt-0.5 size-4 shrink-0 text-success" aria-hidden="true" />
            <span>{pick(f)}</span>
          </li>
        ))}
      </ul>
      <Link
        to="/contact"
        search={{ subject: tr(`باقة ${name}`, `${name} plan`) }}
        className={btn(pkg.popular ? "primary" : "outline", "md", "mt-6 w-full")}
      >
        {pkg.price !== null ? tr("اطلب هذه الباقة", "Choose this plan") : tr("اطلب عرض سعر", "Request a quote")}
      </Link>
    </article>
  );
}
