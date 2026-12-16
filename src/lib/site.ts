import type { L } from "./preferences";

const l = (ar: string, en: string): L => ({ ar, en });

export const NAV_LINKS = [
  { to: "/", label: l("الرئيسية", "Home") },
  { to: "/services", label: l("خدماتنا", "Services") },
  { to: "/pricing", label: l("الباقات والأسعار", "Pricing") },
  { to: "/portfolio", label: l("أعمالنا السابقة", "Our Work") },
  { to: "/about", label: l("من نحن", "About") },
  { to: "/faq", label: l("الأسئلة الشائعة", "FAQ") },
  { to: "/contact", label: l("تواصل معنا", "Contact") },
] as const;

export const WHY_US: { icon: string; title: L; body: L }[] = [
  {
    icon: "Brain",
    title: l("نفكر بعمق قبل أن نبني", "We think deep before we build"),
    body: l(
      "نفهم نشاطك وجمهورك وأهدافك أولًا، ثم نقترح الحل الأنسب لا الأسهل.",
      "We understand your business, audience and goals first, then propose the right solution, not the easiest one.",
    ),
  },
  {
    icon: "Zap",
    title: l("أداء وسرعة عالية", "Speed and performance"),
    body: l(
      "مواقع خفيفة وسريعة التحميل تمنح زوارك تجربة سلسة على كل الأجهزة.",
      "Lightweight, fast-loading sites that give visitors a smooth experience on every device.",
    ),
  },
  {
    icon: "Languages",
    title: l("عربي وإنجليزي بإتقان", "Arabic and English, done properly"),
    body: l(
      "دعم كامل للغتين واتجاه الصفحة، بتفاصيل مضبوطة لا ترجمة آلية.",
      "Full support for both languages and directions, with careful detail rather than machine translation.",
    ),
  },
  {
    icon: "ShieldCheck",
    title: l("أمان وموثوقية", "Security and reliability"),
    body: l(
      "بنية آمنة وحماية للبيانات ونسخ احتياطي لتطمئن على عملك.",
      "A secure foundation, data protection and backups so your business is safe.",
    ),
  },
  {
    icon: "MessagesSquare",
    title: l("تواصل واضح في كل مرحلة", "Clear communication at every stage"),
    body: l(
      "تعرف دائمًا أين وصل مشروعك، ولا ننتقل لمرحلة دون موافقتك.",
      "You always know where your project stands, and nothing moves forward without your approval.",
    ),
  },
  {
    icon: "LifeBuoy",
    title: l("دعم بعد التسليم", "Support after delivery"),
    body: l(
      "لا تنتهي علاقتنا عند الإطلاق؛ نبقى معك للدعم والتطوير.",
      "Our work does not end at launch; we stay with you for support and growth.",
    ),
  },
];

export const PROCESS_STEPS: { icon: string; title: L; body: L }[] = [
  {
    icon: "Send",
    title: l("إرسال الطلب", "Send your request"),
    body: l("تخبرنا بفكرتك واحتياجك عبر نموذج التواصل.", "Tell us your idea and needs through the contact form."),
  },
  {
    icon: "ClipboardCheck",
    title: l("مراجعة الطلب", "Request review"),
    body: l("ندرس المتطلبات ونتواصل معك لتوضيح التفاصيل.", "We study the requirements and contact you to clarify details."),
  },
  {
    icon: "FileText",
    title: l("عرض السعر", "Quote"),
    body: l("نرسل عرضًا واضحًا بالنطاق والمدة والتكلفة.", "We send a clear quote with scope, timeline and cost."),
  },
  {
    icon: "Handshake",
    title: l("الاتفاق والدفعة المقدمة", "Agreement and deposit"),
    body: l("بعد موافقتك وسداد الدفعة المقدمة يبدأ العمل.", "Work starts once you approve and pay the deposit."),
  },
  {
    icon: "Palette",
    title: l("التصميم", "Design"),
    body: l("نصمم الواجهات ونعرضها عليك لاعتمادها.", "We design the interfaces and share them for your approval."),
  },
  {
    icon: "Code2",
    title: l("التطوير", "Development"),
    body: l("نحوّل التصميم إلى موقع يعمل بكل مزاياه.", "We turn the design into a fully working site."),
  },
  {
    icon: "RefreshCcw",
    title: l("المراجعة والتعديلات", "Review and revisions"),
    body: l("تجرّب الموقع وننفذ ملاحظاتك ونختبر كل شيء.", "You try the site, we apply your notes and test everything."),
  },
  {
    icon: "PackageCheck",
    title: l("التسليم النهائي", "Final delivery"),
    body: l("نطلق الموقع ونسلّمك كل البيانات والملفات.", "We launch the site and hand over all access and files."),
  },
];
