import type { L } from "./preferences";
import type { Faq, Package, PortfolioItem, Service } from "./content";

const l = (ar: string, en: string): L => ({ ar, en });

export const FALLBACK_SERVICES: Service[] = [
  {
    id: "s1",
    slug: "web-development",
    title: l("تطوير المواقع الإلكترونية", "Website Development"),
    summary: l(
      "مواقع سريعة وحديثة تعكس هوية نشاطك وتعمل بسلاسة على كل الأجهزة.",
      "Fast, modern websites that reflect your brand and run smoothly on every device.",
    ),
    description: l(
      "نبني مواقع تعريفية ومواقع شركات بأداء عالٍ وبنية نظيفة، مع اهتمام بالتفاصيل من أول سطر حتى الإطلاق، لتحصل على موقع يسهل إدارته ويترك انطباعًا احترافيًا لدى زوارك.",
      "We build corporate and brochure websites with high performance and clean structure, cared for from the first line to launch, so you get a site that is easy to manage and leaves a professional impression.",
    ),
    category: "web",
    icon: "Globe",
    features: [
      l("تصميم متجاوب مع كل الشاشات", "Responsive on every screen"),
      l("سرعة تحميل عالية", "High loading speed"),
      l("لوحة تحكم سهلة للمحتوى", "Easy content management"),
      l("تهيئة أساسية لمحركات البحث", "Search-engine-ready foundation"),
    ],
  },
  {
    id: "s2",
    slug: "ecommerce",
    title: l("المتاجر الإلكترونية", "Online Stores"),
    summary: l(
      "متجر متكامل لعرض منتجاتك واستقبال الطلبات والمدفوعات بأمان.",
      "A complete store to showcase products and take orders and payments securely.",
    ),
    description: l(
      "نصمم ونطور متاجر إلكترونية بتجربة شراء واضحة وسريعة، مع إدارة للمنتجات والمخزون والطلبات، وربط بوسائل الدفع والشحن المناسبة لسوقك.",
      "We design and develop online stores with a clear, fast buying experience, product, stock and order management, and the payment and shipping options that fit your market.",
    ),
    category: "ecommerce",
    icon: "ShoppingCart",
    features: [
      l("إدارة المنتجات والمخزون", "Product and stock management"),
      l("ربط بوابات الدفع", "Payment gateway integration"),
      l("كوبونات وعروض", "Coupons and offers"),
      l("تقارير المبيعات", "Sales reports"),
    ],
  },
  {
    id: "s3",
    slug: "web-apps",
    title: l("تطبيقات الويب والأنظمة", "Web Apps & Systems"),
    summary: l(
      "أنظمة مخصصة ولوحات تحكم تنظّم عملك وتختصر وقت فريقك.",
      "Custom systems and dashboards that organise your work and save your team time.",
    ),
    description: l(
      "نحوّل إجراءات عملك إلى نظام رقمي مخصص: حجوزات، إدارة عملاء، لوحات متابعة، وبوابات للعملاء، مع صلاحيات للمستخدمين وقاعدة بيانات آمنة.",
      "We turn your business processes into a custom digital system: bookings, customer management, dashboards and client portals, with user permissions and a secure database.",
    ),
    category: "apps",
    icon: "LayoutDashboard",
    features: [
      l("حسابات وصلاحيات المستخدمين", "User accounts and permissions"),
      l("لوحات تحكم وتقارير", "Dashboards and reports"),
      l("ربط مع خدمات خارجية", "Third-party integrations"),
      l("قابلية للتوسع مع نمو عملك", "Scales as your business grows"),
    ],
  },
  {
    id: "s4",
    slug: "ui-ux-design",
    title: l("تصميم الواجهات وتجربة المستخدم", "UI / UX Design"),
    summary: l(
      "واجهات أنيقة وسهلة الاستخدام مبنية على فهم حقيقي لجمهورك.",
      "Elegant, easy-to-use interfaces built on a real understanding of your audience.",
    ),
    description: l(
      "نبدأ بدراسة المستخدم ورحلته، ثم نرسم مخططات أولية ونماذج تفاعلية قبل التنفيذ، لتتأكد من شكل المنتج وطريقة عمله قبل كتابة أي كود.",
      "We start with the user and their journey, then create wireframes and interactive prototypes before development, so you can confirm how the product looks and works before any code is written.",
    ),
    category: "design",
    icon: "Palette",
    features: [
      l("مخططات أولية ونماذج تفاعلية", "Wireframes and prototypes"),
      l("نظام تصميم متكامل", "A complete design system"),
      l("دعم العربية والإنجليزية", "Arabic and English support"),
      l("وضع داكن وفاتح", "Dark and light modes"),
    ],
  },
  {
    id: "s5",
    slug: "branding",
    title: l("الهوية البصرية", "Brand Identity"),
    summary: l(
      "شعار وألوان وخطوط تمنح علامتك حضورًا مميزًا وثابتًا.",
      "A logo, colours and type that give your brand a distinctive, consistent presence.",
    ),
    description: l(
      "نصمم هوية بصرية متكاملة تبدأ من الشعار وتمتد إلى الألوان والخطوط وقواعد الاستخدام، لتظهر علامتك بشكل موحد على موقعك وكل قنواتك.",
      "We design a complete identity from the logo through colours, typography and usage rules, so your brand looks consistent on your site and every channel.",
    ),
    category: "design",
    icon: "PenTool",
    features: [
      l("تصميم الشعار", "Logo design"),
      l("لوحة الألوان والخطوط", "Colour palette and typography"),
      l("دليل استخدام الهوية", "Brand guidelines"),
      l("قوالب للسوشيال ميديا", "Social media templates"),
    ],
  },
  {
    id: "s6",
    slug: "seo",
    title: l("تحسين محركات البحث", "Search Engine Optimisation"),
    summary: l(
      "نساعد عملاءك على إيجادك عبر تحسين ظهور موقعك في نتائج البحث.",
      "We help customers find you by improving how your site appears in search results.",
    ),
    description: l(
      "نراجع موقعك تقنيًا ومن ناحية المحتوى، ونحسّن السرعة والبنية والكلمات المفتاحية، ونتابع النتائج بتقارير واضحة.",
      "We review your site technically and editorially, improve speed, structure and keywords, and track results with clear reports.",
    ),
    category: "marketing",
    icon: "Search",
    features: [
      l("فحص تقني شامل", "Full technical audit"),
      l("بحث الكلمات المفتاحية", "Keyword research"),
      l("تحسين المحتوى والصفحات", "Content and page optimisation"),
      l("تقارير أداء دورية", "Regular performance reports"),
    ],
  },
  {
    id: "s7",
    slug: "landing-pages",
    title: l("صفحات الهبوط", "Landing Pages"),
    summary: l(
      "صفحة واحدة مركّزة لحملتك أو منتجك، مصممة لتحويل الزوار إلى عملاء.",
      "One focused page for your campaign or product, designed to turn visitors into customers.",
    ),
    description: l(
      "نصمم صفحات هبوط سريعة برسالة واضحة ودعوة مباشرة لاتخاذ إجراء، مع نماذج لجمع بيانات المهتمين وربطها بأدواتك.",
      "We design fast landing pages with a clear message and a direct call to action, with lead forms connected to your tools.",
    ),
    category: "web",
    icon: "Rocket",
    features: [
      l("رسالة واضحة ودعوة للإجراء", "Clear message and call to action"),
      l("نماذج جمع البيانات", "Lead capture forms"),
      l("تسليم سريع", "Quick delivery"),
      l("جاهزة للحملات الإعلانية", "Ready for ad campaigns"),
    ],
  },
  {
    id: "s8",
    slug: "maintenance",
    title: l("الصيانة والدعم الفني", "Maintenance & Support"),
    summary: l(
      "متابعة مستمرة لموقعك: تحديثات، نسخ احتياطي، وحل سريع للمشكلات.",
      "Ongoing care for your site: updates, backups and fast problem solving.",
    ),
    description: l(
      "نبقي موقعك آمنًا ومحدثًا ويعمل بأفضل أداء، مع نسخ احتياطية دورية ومراقبة ودعم عند الحاجة.",
      "We keep your site secure, up to date and performing at its best, with regular backups, monitoring and support when you need it.",
    ),
    category: "support",
    icon: "LifeBuoy",
    features: [
      l("تحديثات أمنية دورية", "Regular security updates"),
      l("نسخ احتياطي", "Backups"),
      l("مراقبة الأداء", "Performance monitoring"),
      l("دعم فني عند الطلب", "On-demand support"),
    ],
  },
];

export const FALLBACK_PORTFOLIO: PortfolioItem[] = [
  {
    id: "p1",
    title: l("متجر نُسُق للأزياء", "Nusuq Fashion Store"),
    description: l(
      "متجر إلكتروني بتجربة شراء سريعة وإدارة كاملة للمنتجات والطلبات.",
      "An online store with a fast checkout and full product and order management.",
    ),
    category: "ecommerce",
    image: null,
    url: null,
    tags: ["React", "Supabase", "Payments"],
    client: null,
  },
  {
    id: "p2",
    title: l("منصة مَدار للحجوزات", "Madar Booking Platform"),
    description: l(
      "نظام حجز مواعيد مع لوحة تحكم للإدارة وإشعارات للعملاء.",
      "An appointment booking system with an admin dashboard and customer notifications.",
    ),
    category: "apps",
    image: null,
    url: null,
    tags: ["TypeScript", "Dashboard"],
    client: null,
  },
  {
    id: "p3",
    title: l("موقع شركة أُفق العقارية", "Ofoq Real Estate Website"),
    description: l(
      "موقع تعريفي ثنائي اللغة مع عرض للمشروعات ونماذج استفسار.",
      "A bilingual corporate site with project listings and enquiry forms.",
    ),
    category: "web",
    image: null,
    url: null,
    tags: ["RTL", "SEO"],
    client: null,
  },
  {
    id: "p4",
    title: l("هوية رَوْنَق البصرية", "Rawnaq Brand Identity"),
    description: l(
      "شعار ونظام ألوان ودليل استخدام لعلامة تجميل ناشئة.",
      "A logo, colour system and guidelines for an emerging beauty brand.",
    ),
    category: "design",
    image: null,
    url: null,
    tags: ["Branding", "UI"],
    client: null,
  },
  {
    id: "p5",
    title: l("لوحة تحكم لوجستي", "Logisti Dashboard"),
    description: l(
      "لوحة متابعة للشحنات والتقارير اللحظية لفريق العمليات.",
      "A shipment tracking dashboard with live reports for the operations team.",
    ),
    category: "apps",
    image: null,
    url: null,
    tags: ["Analytics", "Realtime"],
    client: null,
  },
  {
    id: "p6",
    title: l("صفحة هبوط تطبيق زاد", "Zad App Landing Page"),
    description: l(
      "صفحة إطلاق لتطبيق توصيل وجبات مع نموذج تسجيل مسبق.",
      "A launch page for a meal delivery app with a pre-registration form.",
    ),
    category: "marketing",
    image: null,
    url: null,
    tags: ["Landing", "Campaign"],
    client: null,
  },
];

export const FALLBACK_PACKAGES: Package[] = [
  {
    id: "k1",
    key: "starter",
    name: l("Starter", "Starter"),
    description: l("لبداية قوية بموقع تعريفي بسيط وأنيق.", "A strong start with a simple, elegant website."),
    price: 299,
    currency: "USD",
    features: [
      l("حتى 5 صفحات", "Up to 5 pages"),
      l("تصميم متجاوب", "Responsive design"),
      l("نموذج تواصل", "Contact form"),
      l("جولة تعديلات واحدة", "1 revision round"),
      l("دعم لمدة 14 يومًا", "14 days of support"),
    ],
    popular: false,
    delivery: l("7 – 10 أيام", "7 – 10 days"),
  },
  {
    id: "k2",
    key: "professional",
    name: l("Professional", "Professional"),
    description: l("للأنشطة التي تريد حضورًا رقميًا متكاملًا.", "For businesses that want a complete digital presence."),
    price: 699,
    currency: "USD",
    features: [
      l("حتى 12 صفحة", "Up to 12 pages"),
      l("دعم العربية والإنجليزية", "Arabic and English"),
      l("لوحة تحكم للمحتوى", "Content dashboard"),
      l("تهيئة لمحركات البحث", "SEO setup"),
      l("3 جولات تعديلات", "3 revision rounds"),
      l("دعم لمدة 30 يومًا", "30 days of support"),
    ],
    popular: true,
    delivery: l("2 – 3 أسابيع", "2 – 3 weeks"),
  },
  {
    id: "k3",
    key: "business",
    name: l("Business", "Business"),
    description: l("للمتاجر والمنصات التي تحتاج مزايا متقدمة.", "For stores and platforms that need advanced features."),
    price: 1499,
    currency: "USD",
    features: [
      l("متجر إلكتروني أو نظام حسابات", "Online store or user accounts"),
      l("ربط بوابات الدفع", "Payment integration"),
      l("لوحة تحكم متكاملة", "Full admin dashboard"),
      l("تقارير وإحصاءات", "Reports and analytics"),
      l("5 جولات تعديلات", "5 revision rounds"),
      l("دعم لمدة 60 يومًا", "60 days of support"),
    ],
    popular: false,
    delivery: l("4 – 6 أسابيع", "4 – 6 weeks"),
  },
  {
    id: "k4",
    key: "custom",
    name: l("Custom", "Custom"),
    description: l("لمشروع بمتطلبات خاصة لا تناسبه الباقات الجاهزة.", "For a project whose needs go beyond the ready-made plans."),
    price: null,
    currency: "USD",
    features: [
      l("تحليل متطلبات مفصل", "Detailed requirements analysis"),
      l("مزايا وتكاملات حسب الطلب", "Features and integrations on demand"),
      l("خطة زمنية مخصصة", "A tailored timeline"),
      l("عرض سعر بعد المراجعة", "A quote after review"),
    ],
    popular: false,
    delivery: l("حسب نطاق المشروع", "Depends on scope"),
  },
];

export const FALLBACK_FAQS: Faq[] = [
  {
    id: "f1",
    question: l("كيف أبدأ مشروعي معكم؟", "How do I start my project with you?"),
    answer: l(
      "أرسل طلبك من صفحة «تواصل معنا» مع وصف مختصر لفكرتك. نراجع الطلب ونتواصل معك لتوضيح التفاصيل ثم نرسل لك عرض السعر.",
      "Send your request from the Contact page with a short description of your idea. We review it, get in touch to clarify details, then send you a quote.",
    ),
  },
  {
    id: "f2",
    question: l("كم يستغرق تنفيذ الموقع؟", "How long does a website take?"),
    answer: l(
      "تختلف المدة حسب حجم المشروع؛ المواقع التعريفية البسيطة تستغرق نحو أسبوع إلى عشرة أيام، والمشروعات الأكبر تُحدد مدتها في عرض السعر.",
      "It depends on the size of the project; simple websites take about a week to ten days, and larger projects get a timeline in the quote.",
    ),
  },
  {
    id: "f3",
    question: l("كيف تُحدد تكلفة المشروعات المخصصة؟", "How are custom projects priced?"),
    answer: l(
      "المشروعات المخصصة لا يكون لها سعر ثابت. نراجع متطلباتك أولًا ثم نرسل عرض سعر واضحًا يتضمن النطاق والمدة والتكلفة.",
      "Custom projects have no fixed price. We review your requirements first, then send a clear quote covering scope, timeline and cost.",
    ),
  },
  {
    id: "f4",
    question: l("هل يدعم الموقع اللغتين العربية والإنجليزية؟", "Will the site support Arabic and English?"),
    answer: l(
      "نعم، نبني المواقع بدعم كامل للعربية (من اليمين لليسار) والإنجليزية مع زر للتبديل بينهما.",
      "Yes. We build sites with full Arabic (right-to-left) and English support and a switch between them.",
    ),
  },
  {
    id: "f5",
    question: l("هل يمكنني طلب تعديلات بعد التسليم؟", "Can I request changes after delivery?"),
    answer: l(
      "كل باقة تتضمن عددًا من جولات التعديل وفترة دعم بعد التسليم. التعديلات الإضافية خارج النطاق المتفق عليه تُسعَّر بشكل منفصل.",
      "Each plan includes a number of revision rounds and a support period after delivery. Extra changes outside the agreed scope are quoted separately.",
    ),
  },
  {
    id: "f6",
    question: l("هل أملك الموقع بعد التسليم؟", "Do I own the site after delivery?"),
    answer: l(
      "نعم، بعد سداد كامل المستحقات تنتقل إليك ملكية الموقع ومحتواه وملفاته.",
      "Yes. Once the project is paid in full, ownership of the site, its content and its files transfers to you.",
    ),
  },
  {
    id: "f7",
    question: l("هل تقدمون خدمات الصيانة بعد الإطلاق؟", "Do you offer maintenance after launch?"),
    answer: l(
      "نعم، نقدم خطط صيانة ودعم فني تشمل التحديثات والنسخ الاحتياطي ومتابعة الأداء.",
      "Yes. We offer maintenance and support plans covering updates, backups and performance monitoring.",
    ),
  },
  {
    id: "f8",
    question: l("كيف أتابع تقدم مشروعي؟", "How do I follow my project's progress?"),
    answer: l(
      "نشاركك التقدم في كل مرحلة، من التصميم إلى التطوير والمراجعة، ونأخذ موافقتك قبل الانتقال إلى المرحلة التالية.",
      "We share progress at every stage, from design to development and review, and get your approval before moving on.",
    ),
  },
];
