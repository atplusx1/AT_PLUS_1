import { createFileRoute, Link } from "@tanstack/react-router";
import {
  Check,
  ChevronDown,
  Coins,
  Copy,
  Headset,
  LayoutGrid,
  LayoutTemplate,
  Link2,
  MessageCircle,
  Rocket,
  Search,
  Server,
  ShieldCheck,
  Wallet,
  X,
  type LucideIcon,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import assistantArt from "@/assets/faq-assistant.webp";
import headsetArt from "@/assets/faq-headset.webp";
import { btn, Container } from "@/components/ui-kit";
import { useSession } from "@/lib/auth";
import { FAQ_ENTRIES, searchFaq, type FaqEntry } from "@/lib/faq";
import { DEFAULT_FAQ } from "@/lib/faq-defaults";
import { usePrefs } from "@/lib/preferences";
import { seo } from "@/lib/seo";
import { cn } from "@/lib/utils";

type FaqSearch = { q?: string; cat?: string; id?: string };

export const Route = createFileRoute("/faq")({
  validateSearch: (search: Record<string, unknown>): FaqSearch => {
    const out: FaqSearch = {};
    const q = search["q"];
    const cat = search["cat"];
    const id = search["id"];
    if (typeof q === "string" && q) out.q = q;
    if (typeof cat === "string" && cat) out.cat = cat;
    if (typeof id === "string" && id) out.id = id;
    return out;
  },
  head: () => ({
    meta: seo(
      "الأسئلة الشائعة",
      "مركز مساعدة AT_PLUS_1: إجابات عن الخدمات وطلب المواقع والأسعار والدفع والتسليم والاستضافة ونظام AT_POINT والدعم الفني.",
    ),
  }),
  component: FaqPage,
});

const ICONS: Record<string, LucideIcon> = {
  layout: LayoutTemplate,
  wallet: Wallet,
  rocket: Rocket,
  server: Server,
  shield: ShieldCheck,
  coins: Coins,
  headset: Headset,
};

const artMask = "[mask-image:radial-gradient(circle,black_48%,transparent_70%)]";

function FaqPage() {
  const { tr, pick } = usePrefs();
  const { session } = useSession();
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const [text, setText] = useState(search.q ?? "");
  const [copied, setCopied] = useState<"answer" | "link" | null>(null);

  // The address follows the search box a moment after typing stops, so results can be shared.
  useEffect(() => {
    const handle = setTimeout(() => {
      void navigate({
        to: ".",
        search: (prev) => {
          const { q: _q, ...rest } = prev;
          return text.trim() ? { ...rest, q: text.trim() } : rest;
        },
        replace: true,
        resetScroll: false,
      });
    }, 250);
    return () => clearTimeout(handle);
  }, [text, navigate]);

  useEffect(() => {
    if (!copied) return;
    const handle = setTimeout(() => setCopied(null), 1800);
    return () => clearTimeout(handle);
  }, [copied]);

  const category = DEFAULT_FAQ.find((c) => c.slug === search.cat);
  const results = useMemo(() => searchFaq(FAQ_ENTRIES, text, category?.slug), [text, category?.slug]);
  const selected = results.find((entry) => entry.id === search.id) ?? results[0];
  const featured = FAQ_ENTRIES.filter((entry) => entry.featured);
  const searching = text.trim() !== "";

  const setCategory = (slug: string | undefined) =>
    void navigate({
      to: ".",
      search: (prev) => {
        const { cat: _cat, id: _id, ...rest } = prev;
        return slug ? { ...rest, cat: slug } : rest;
      },
      replace: true,
      resetScroll: false,
    });

  const openQuestion = (entry: FaqEntry, toggle = false) =>
    void navigate({
      to: ".",
      search: (prev) => {
        const { id: _id, ...rest } = prev;
        return toggle && prev.id === entry.id ? rest : { ...rest, id: entry.id };
      },
      replace: true,
      resetScroll: false,
    });

  const openFeatured = (entry: FaqEntry) => {
    setText("");
    void navigate({ to: ".", search: { id: entry.id }, replace: true, resetScroll: false });
    document.getElementById("faq-questions")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const copy = async (kind: "answer" | "link", entry: FaqEntry) => {
    const value =
      kind === "answer"
        ? `${pick(entry.question)}\n\n${pick(entry.answer)}`
        : `${window.location.origin}/faq?id=${encodeURIComponent(entry.id)}`;
    try {
      await navigator.clipboard.writeText(value);
      setCopied(kind);
    } catch {
      setCopied(null);
    }
  };

  const supportLink = (section: "support" | "messages", label: string, variant: "primary" | "outline", Icon: LucideIcon, size: "sm" | "lg" = "lg") =>
    session ? (
      <Link to="/account" search={{ section }} className={btn(variant, size)}>
        <Icon className="size-4" aria-hidden="true" />
        {label}
      </Link>
    ) : (
      <Link to="/login" className={btn(variant, size)}>
        <Icon className="size-4" aria-hidden="true" />
        {label}
      </Link>
    );

  const actions = (entry: FaqEntry) => (
    <div className="mt-6 flex flex-wrap items-center gap-2">
      <button type="button" onClick={() => void copy("answer", entry)} className={btn("outline", "sm")}>
        {copied === "answer" ? <Check className="size-4 text-success" aria-hidden="true" /> : <Copy className="size-4" aria-hidden="true" />}
        {copied === "answer" ? tr("تم النسخ", "Copied") : tr("نسخ الإجابة", "Copy answer")}
      </button>
      <button type="button" onClick={() => void copy("link", entry)} className={btn("outline", "sm")}>
        {copied === "link" ? <Check className="size-4 text-success" aria-hidden="true" /> : <Link2 className="size-4" aria-hidden="true" />}
        {copied === "link" ? tr("تم نسخ الرابط", "Link copied") : tr("نسخ رابط السؤال", "Copy link")}
      </button>
      {supportLink("support", tr("تواصل مع الدعم", "Contact support"), "primary", Headset, "sm")}
    </div>
  );

  return (
    <>
      <header className="relative overflow-hidden border-b border-border pt-28 pb-12 sm:pt-36 sm:pb-16">
        <div className="bg-grid absolute inset-0" aria-hidden="true" />
        <div className="absolute start-[8%] top-0 size-80 rounded-full bg-brand-violet/20 blur-3xl" aria-hidden="true" />
        <div className="absolute end-[8%] top-10 size-80 rounded-full bg-brand-cyan/15 blur-3xl" aria-hidden="true" />
        <Container className="relative">
          <div className="grid items-center gap-8 lg:grid-cols-[minmax(0,1fr)_auto]">
            <div className="text-center lg:text-start">
              <span className="inline-flex items-center rounded-full border border-primary/30 bg-primary/10 px-3.5 py-1 text-xs font-semibold tracking-wide text-primary">
                AT_PLUS_1
              </span>
              <h1 className="animate-fade-up mt-5 text-4xl leading-tight font-extrabold tracking-tight text-foreground sm:text-6xl">
                {tr("الأسئلة الشائعة", "FAQ")}
              </h1>
              <p className="text-gradient mt-3 text-lg font-semibold sm:text-xl" dir="ltr">
                Frequently Asked Questions
              </p>
              <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg lg:mx-0">
                {tr(
                  "أهلًا بك في مركز مساعدة AT_PLUS_1. هنا تجد إجابات واضحة عن خدماتنا وطلب المواقع والأسعار والتسليم ونظام AT_POINT.",
                  "Welcome to the AT_PLUS_1 help centre. Find clear answers about our services, ordering a website, pricing, delivery and AT_POINT.",
                )}
              </p>
            </div>
            <img
              src={assistantArt}
              alt={tr("مساعد AT_PLUS_1 الذكي", "The AT_PLUS_1 smart assistant")}
              width={720}
              height={720}
              fetchPriority="high"
              className={cn("mx-auto size-52 motion-safe:animate-float sm:size-64 lg:size-80", artMask)}
            />
          </div>

          <div className="mx-auto mt-8 max-w-3xl">
            <label className="glass gradient-border flex items-center gap-3 rounded-2xl px-5 py-4 transition-shadow focus-within:shadow-glow">
              <Search className="size-5 shrink-0 text-primary" aria-hidden="true" />
              <input
                type="search"
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder={tr("ابحث عن سؤالك أو الخدمة التي تحتاج إلى معرفة تفاصيلها...", "Search for your question or the service you want to know about...")}
                aria-label={tr("ابحث في الأسئلة الشائعة", "Search the FAQ")}
                className="min-w-0 flex-1 bg-transparent text-base text-foreground placeholder:text-muted-foreground focus:outline-hidden [&::-webkit-search-cancel-button]:hidden"
              />
              {searching ? (
                <button
                  type="button"
                  onClick={() => setText("")}
                  aria-label={tr("مسح البحث", "Clear search")}
                  className="grid size-8 shrink-0 place-items-center rounded-full text-muted-foreground transition hover:bg-accent hover:text-foreground"
                >
                  <X className="size-4" aria-hidden="true" />
                </button>
              ) : null}
            </label>
            <p className="mt-3 min-h-5 text-center text-sm text-muted-foreground" role="status" aria-live="polite">
              {searching || category
                ? tr(`عدد النتائج المطابقة: ${results.length}`, `Matching results: ${results.length}`)
                : ""}
            </p>
          </div>
        </Container>
      </header>

      <section className="py-12 sm:py-16" aria-label={tr("أقسام الأسئلة", "Question sections")}>
        <Container>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            <CategoryCard
              icon={LayoutGrid}
              name={tr("كل الأقسام", "All sections")}
              count={FAQ_ENTRIES.length}
              active={!category}
              onClick={() => setCategory(undefined)}
            />
            {DEFAULT_FAQ.map((c) => (
              <CategoryCard
                key={c.slug}
                icon={ICONS[c.icon] ?? LayoutGrid}
                name={pick(c.name)}
                count={c.faqs.length}
                active={category?.slug === c.slug}
                onClick={() => setCategory(c.slug)}
              />
            ))}
          </div>

          {!searching && !category ? (
            <div className="mt-10">
              <h2 className="text-lg font-bold text-foreground">{tr("الأسئلة الأكثر أهمية", "Most important questions")}</h2>
              <div className="mt-4 flex flex-wrap gap-2">
                {featured.map((entry) => (
                  <button
                    key={entry.id}
                    type="button"
                    onClick={() => openFeatured(entry)}
                    className="rounded-full border border-border bg-surface px-4 py-2 text-start text-sm text-foreground transition hover:border-primary hover:text-primary"
                  >
                    {pick(entry.question)}
                  </button>
                ))}
              </div>
            </div>
          ) : null}

          <div id="faq-questions" className="mt-10 scroll-mt-24">
            {results.length === 0 || !selected ? (
              <div className="glass mx-auto max-w-2xl rounded-3xl p-8 text-center">
                <h2 className="text-xl font-bold text-foreground">{tr("لا توجد نتائج مطابقة لبحثك", "No results match your search")}</h2>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  {tr(
                    "جرّب كلمات أخرى أو قسمًا آخر، أو تواصل مع الدعم الفني وسنجيبك مباشرة.",
                    "Try other words or another section, or contact support and we will answer you directly.",
                  )}
                </p>
                <div className="mt-6 flex flex-wrap justify-center gap-3">
                  <button type="button" onClick={() => { setText(""); setCategory(undefined); }} className={btn("outline", "sm")}>
                    {tr("عرض كل الأسئلة", "Show all questions")}
                  </button>
                  {supportLink("support", tr("تواصل مع الدعم الفني", "Contact support"), "primary", Headset, "sm")}
                </div>
              </div>
            ) : (
              <div className="grid items-start gap-6 lg:grid-cols-2">
                <div>
                  <h2 className="mb-4 text-xl font-bold text-foreground">
                    {category ? pick(category.name) : searching ? tr("نتائج البحث", "Search results") : tr("كل الأسئلة", "All questions")}
                  </h2>
                  <ol className="grid gap-3">
                    {results.map((entry) => {
                      const active = entry.id === selected.id;
                      // On phones a question opens only when its id is in the address, so every one can be closed.
                      const openOnPhone = entry.id === search.id;
                      return (
                        <li key={entry.id}>
                          <button
                            type="button"
                            onClick={() => openQuestion(entry, true)}
                            aria-expanded={openOnPhone}
                            aria-controls={`faq-answer-${entry.id}`}
                            className={cn(
                              "glass flex w-full items-center gap-3 rounded-2xl px-4 py-4 text-start transition-all duration-300 hover:border-primary/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                              active && "lg:border-primary lg:bg-primary/10 lg:shadow-glow",
                              openOnPhone && "max-lg:border-primary max-lg:bg-primary/10",
                            )}
                          >
                            <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-primary/10 text-sm font-bold text-primary">
                              {entry.number}
                            </span>
                            <span className="min-w-0 flex-1 text-sm font-bold text-foreground sm:text-base">{pick(entry.question)}</span>
                            <ChevronDown
                              className={cn(
                                "size-5 shrink-0 text-primary transition-transform duration-300 lg:rtl:rotate-90 lg:ltr:-rotate-90",
                                openOnPhone && "max-lg:rotate-180",
                              )}
                              aria-hidden="true"
                            />
                          </button>
                          {openOnPhone ? (
                            <div id={`faq-answer-${entry.id}`} className="animate-fade-up px-4 pt-4 pb-2 lg:hidden">
                              <p className="text-xs font-semibold text-primary">{pick(entry.categoryName)}</p>
                              <p className="mt-2 text-sm leading-loose text-muted-foreground">{pick(entry.answer)}</p>
                              {actions(entry)}
                            </div>
                          ) : null}
                        </li>
                      );
                    })}
                  </ol>
                </div>

                <aside className="sticky top-24 hidden lg:block" aria-live="polite">
                  <div key={selected.id} className="glass gradient-border shadow-glow animate-fade-up rounded-3xl bg-primary/5 p-8">
                    <p className="inline-flex rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
                      {pick(selected.categoryName)}
                    </p>
                    <p className="mt-5 text-sm font-semibold text-muted-foreground">{tr("الإجابة", "Answer")}</p>
                    <h3 className="mt-1 text-2xl leading-snug font-extrabold text-foreground">{pick(selected.question)}</h3>
                    <p className="mt-4 text-base leading-loose text-muted-foreground">{pick(selected.answer)}</p>
                    {actions(selected)}
                  </div>
                </aside>
              </div>
            )}
          </div>
        </Container>
      </section>

      <section className="pb-16 sm:pb-20">
        <Container>
          <div className="glass gradient-border relative overflow-hidden rounded-3xl p-8 sm:p-10">
            <div className="absolute -start-10 -top-10 size-64 rounded-full bg-brand-violet/25 blur-3xl" aria-hidden="true" />
            <div className="absolute -end-10 -bottom-10 size-64 rounded-full bg-brand-cyan/20 blur-3xl" aria-hidden="true" />
            <div className="relative grid items-center gap-6 text-center md:grid-cols-[auto_minmax(0,1fr)] md:text-start">
              <img
                src={headsetArt}
                alt=""
                width={720}
                height={720}
                loading="lazy"
                className={cn("mx-auto size-36 sm:size-44", artMask)}
              />
              <div>
                <h2 className="text-2xl font-extrabold text-foreground sm:text-3xl">{tr("لم تجد إجابة لسؤالك؟", "Didn't find your answer?")}</h2>
                <p className="mt-2 text-base text-muted-foreground">
                  {tr("فريق AT_PLUS_1 مستعد لمساعدتك والإجابة عن استفساراتك.", "The AT_PLUS_1 team is ready to help and answer your questions.")}
                </p>
                <div className="mt-6 flex flex-wrap justify-center gap-3 md:justify-start">
                  {supportLink("support", tr("تواصل مع الدعم الفني", "Contact support"), "primary", Headset)}
                  {supportLink("messages", tr("فتح محادثة جديدة", "Start a new conversation"), "outline", MessageCircle)}
                </div>
                {!session ? (
                  <p className="mt-3 text-xs text-muted-foreground">
                    {tr("سيُطلب منك تسجيل الدخول أولًا.", "You will be asked to sign in first.")}
                  </p>
                ) : null}
              </div>
            </div>
          </div>
          <p className="mt-10 text-center text-sm font-semibold tracking-wide text-muted-foreground" dir="ltr">
            AT_PLUS_1 — Manage. Build. Deliver.
          </p>
        </Container>
      </section>
    </>
  );
}

function CategoryCard({
  icon: Icon,
  name,
  count,
  active,
  onClick,
}: {
  icon: LucideIcon;
  name: string;
  count: number;
  active: boolean;
  onClick: () => void;
}) {
  const { tr } = usePrefs();
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "glass group flex flex-col items-start gap-3 rounded-2xl p-4 text-start transition-all duration-300 hover:-translate-y-0.5 hover:border-primary/60 hover:shadow-glow focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:p-5",
        active && "border-primary bg-primary/10 shadow-glow",
      )}
    >
      <span className="grid size-11 place-items-center rounded-xl bg-brand-gradient text-on-brand">
        <Icon className="size-5" aria-hidden="true" />
      </span>
      <span className="text-sm font-bold text-foreground sm:text-base">{name}</span>
      <span className="text-xs text-muted-foreground">{tr(`${count} أسئلة`, `${count} questions`)}</span>
    </button>
  );
}
