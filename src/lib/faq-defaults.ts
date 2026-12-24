// The help-centre content the owner wrote. It is what the page shows until the FAQ tables exist
// in the database. Every answer names only what the site really has.
import type { L } from "./preferences";

export type DefaultFaqCategory = {
  slug: string;
  icon: string;
  name: L;
  faqs: { question: L; answer: L; featured?: boolean }[];
};

export const DEFAULT_FAQ: DefaultFaqCategory[] = [
  {
    slug: "services",
    icon: "layout",
    name: { ar: "الخدمات وطلب المواقع", en: "Services & ordering a website" },
    faqs: [
      {
        featured: true,
        question: { ar: "ما هي خدمات AT_PLUS_1؟", en: "What services does AT_PLUS_1 offer?" },
        answer: {
          ar: "نقدم خدمات تصميم وتطوير المواقع الإلكترونية، والمتاجر الإلكترونية، والمنصات التعليمية، ومواقع الشركات والأعمال الشخصية، بالإضافة إلى تصميم واجهات المستخدم وتطوير الأنظمة ولوحات التحكم حسب احتياجات المشروع.",
          en: "We design and develop websites, online stores, e-learning platforms, and company and personal business sites, as well as user interface design and custom systems and dashboards built around each project's needs.",
        },
      },
      {
        featured: true,
        question: { ar: "كيف يمكنني طلب تصميم موقع إلكتروني؟", en: "How do I order a website design?" },
        answer: {
          ar: "يمكنك إنشاء حساب على AT_PLUS_1، ثم الانتقال إلى قسم «طلب خدمة جديدة»، واختيار نوع الموقع والخدمات والخصائص المطلوبة، وإرسال تفاصيل مشروعك لمراجعتها من فريقنا.",
          en: "Create an account on AT_PLUS_1, go to “New request”, choose the type of site, services and features you need, then send your project details for our team to review.",
        },
      },
      {
        question: { ar: "هل يمكنني طلب موقع بفكرة خاصة؟", en: "Can I order a website for my own custom idea?" },
        answer: {
          ar: "بالتأكيد! يمكنك تقديم فكرتك ومتطلباتك بالتفصيل، وسنراجعها لتحديد إمكانية التنفيذ والتقنيات المناسبة والتكلفة التقديرية.",
          en: "Absolutely! Share your idea and requirements in detail and we will review them to confirm feasibility, the right technologies and an estimated cost.",
        },
      },
      {
        question: { ar: "هل يمكنني مشاهدة تصميم الموقع قبل البدء في البرمجة؟", en: "Can I see the design before development starts?" },
        answer: {
          ar: "نعم، يمكن تقديم نماذج أولية للتصميم والواجهات حسب نطاق المشروع، وإتاحتها لك للمراجعة والاعتماد قبل الانتقال إلى مرحلة التنفيذ.",
          en: "Yes. Depending on the project scope, we can provide design and interface prototypes for you to review and approve before we move on to development.",
        },
      },
      {
        question: { ar: "هل توفرون تصميمات جاهزة؟", en: "Do you offer ready-made designs?" },
        answer: {
          ar: "نعم، يمكن توفير قوالب وتصميمات جاهزة قابلة للمعاينة والتخصيص، وفقًا للخدمات والقوالب المتاحة على المنصة.",
          en: "Yes. Ready-made templates and designs that you can preview and customise are available, depending on the services and templates offered on the platform.",
        },
      },
    ],
  },
  {
    slug: "pricing",
    icon: "wallet",
    name: { ar: "الأسعار والباقات والدفع", en: "Pricing, packages & payment" },
    faqs: [
      {
        featured: true,
        question: { ar: "كيف يتم تحديد سعر الموقع؟", en: "How is the price of a website decided?" },
        answer: {
          ar: "تختلف التكلفة حسب نوع الموقع، وعدد الصفحات، والخصائص المطلوبة، ومستوى التصميم، والتكاملات البرمجية. وتحصل على عرض سعر نهائي بعد مراجعة المتطلبات.",
          en: "The cost depends on the type of site, number of pages, required features, design level and integrations. You receive a final quote once the requirements are reviewed.",
        },
      },
      {
        question: { ar: "ما طرق الدفع المتاحة؟", en: "Which payment methods are available?" },
        answer: {
          ar: "تعرض المنصة طرق الدفع المعتمدة والمتاحة وقت تقديم الطلب. وتظهر تفاصيل الدفع والفواتير داخل حساب العميل.",
          en: "The platform shows the approved payment methods available when you place your request. Payment details and invoices appear inside your client account.",
        },
      },
      {
        question: { ar: "هل أحصل على فاتورة بعد الدفع؟", en: "Do I get an invoice after paying?" },
        answer: {
          ar: "نعم، يتم تسجيل المدفوعات المعتمدة وإتاحة الفواتير والإيصالات المرتبطة بها داخل حسابك.",
          en: "Yes. Approved payments are recorded and their invoices and receipts are available inside your account.",
        },
      },
    ],
  },
  {
    slug: "delivery",
    icon: "rocket",
    name: { ar: "التنفيذ والتسليم", en: "Development & delivery" },
    faqs: [
      {
        featured: true,
        question: { ar: "كم يستغرق تصميم وبرمجة الموقع؟", en: "How long does it take to design and build a website?" },
        answer: {
          ar: "تختلف مدة التنفيذ حسب حجم المشروع وتعقيده والخصائص المطلوبة. يتم تحديد مدة تقديرية ضمن عرض السعر، مع متابعة مراحل التنفيذ من حسابك.",
          en: "Delivery time depends on the project's size, complexity and required features. An estimated duration is set in the quote, and you can follow each stage from your account.",
        },
      },
      {
        question: { ar: "كيف يمكنني متابعة مشروعي؟", en: "How can I follow my project?" },
        answer: {
          ar: "من خلال قسم «مشروعاتي» داخل حسابك، يمكنك متابعة حالة المشروع ونسبة الإنجاز والمراحل التي تم الانتهاء منها والتحديثات المتاحة.",
          en: "In the “My projects” section of your account you can follow the project status, progress percentage, completed stages and available updates.",
        },
      },
      {
        question: { ar: "هل يمكنني التواصل مع المسؤول عن مشروعي؟", en: "Can I talk to the person responsible for my project?" },
        answer: {
          ar: "نعم، يمكنك استخدام نظام الرسائل والتواصل داخل بوابة العميل لمتابعة التفاصيل والاستفسارات المتعلقة بمشروعك.",
          en: "Yes. Use the messaging system inside the client portal to follow up on details and questions about your project.",
        },
      },
      {
        question: { ar: "هل يمكنني طلب تعديلات أثناء التنفيذ؟", en: "Can I request changes during development?" },
        answer: {
          ar: "نعم، يمكنك إرسال طلب تعديل من قسم «الدعم الفني» داخل حسابك. ويتم تقييم الطلب وفقًا لنطاق العمل والاتفاق والباقة المختارة.",
          en: "Yes. Send a change request from the “Support” section of your account. It is assessed against the scope of work, the agreement and the package you chose.",
        },
      },
      {
        question: { ar: "كيف أستلم الموقع بعد الانتهاء؟", en: "How do I receive the website when it is finished?" },
        answer: {
          ar: "بعد الانتهاء من التنفيذ والاختبارات واعتماد التسليم، يتم إتاحة ملفات وروابط المشروع المتفق عليها داخل حسابك، وفقًا لشروط المشروع.",
          en: "Once development and testing are complete and delivery is approved, the agreed project files and links are made available inside your account, according to the project terms.",
        },
      },
    ],
  },
  {
    slug: "hosting",
    icon: "server",
    name: { ar: "الاستضافة والدومين والصيانة", en: "Hosting, domain & maintenance" },
    faqs: [
      {
        question: { ar: "هل يشمل تصميم الموقع حجز الدومين والاستضافة؟", en: "Does the website design include the domain and hosting?" },
        answer: {
          ar: "يتم تحديد ذلك في عرض السعر. بعض المشروعات تشمل خدمات الاستضافة أو الدومين، بينما قد يتم احتسابهما بشكل منفصل.",
          en: "That is set out in the quote. Some projects include hosting or a domain, while in others they are charged separately.",
        },
      },
      {
        question: { ar: "هل يمكنني ربط موقعي بدومين خاص؟", en: "Can I connect my site to my own domain?" },
        answer: {
          ar: "نعم، يمكن ربط الموقع باسم نطاق خاص مثل example.com، وفقًا لإعدادات النطاق والاستضافة.",
          en: "Yes. The site can be connected to a custom domain name such as example.com, depending on the domain and hosting settings.",
        },
      },
      {
        question: { ar: "هل يمكنني تعديل محتوى الموقع بعد التسليم؟", en: "Can I edit the site's content after delivery?" },
        answer: {
          ar: "نعم، يمكن توفير لوحة تحكم لإدارة المحتوى والبيانات وفقًا لنوع المشروع والخصائص المتفق عليها.",
          en: "Yes. A dashboard for managing content and data can be provided, depending on the type of project and the agreed features.",
        },
      },
      {
        question: { ar: "هل تقدمون خدمات الصيانة والتحديث؟", en: "Do you offer maintenance and updates?" },
        answer: {
          ar: "يمكن طلب خدمات الصيانة والدعم والتحديثات بعد التسليم، وفقًا للباقات والخدمات المتاحة والاتفاق المبرم.",
          en: "Maintenance, support and updates can be requested after delivery, according to the available packages and services and the agreement in place.",
        },
      },
      {
        question: { ar: "هل المواقع متوافقة مع الهواتف المحمولة؟", en: "Are the websites mobile-friendly?" },
        answer: {
          ar: "نحرص على تنفيذ تصميمات متجاوبة مع أحجام الشاشات المختلفة، بما يشمل الهواتف والأجهزة اللوحية وأجهزة الكمبيوتر.",
          en: "We build responsive designs that adapt to different screen sizes, including phones, tablets and computers.",
        },
      },
    ],
  },
  {
    slug: "accounts",
    icon: "shield",
    name: { ar: "الحسابات والأمان", en: "Accounts & security" },
    faqs: [
      {
        question: { ar: "كيف يمكنني إنشاء حساب؟", en: "How do I create an account?" },
        answer: {
          ar: "يمكنك إنشاء حساب من خلال صفحة التسجيل، وإدخال البيانات المطلوبة، ثم تسجيل الدخول للوصول إلى بوابة العميل وخدمات المنصة.",
          en: "Create an account from the sign-up page, enter the required details, then sign in to reach the client portal and the platform's services.",
        },
      },
      {
        question: { ar: "نسيت كلمة المرور، ماذا أفعل؟", en: "I forgot my password. What should I do?" },
        answer: {
          ar: "استخدم خيار «نسيت كلمة المرور؟» في صفحة تسجيل الدخول، واتبع خطوات استعادة الحساب المتاحة.",
          en: "Use the “Forgot password?” option on the sign-in page and follow the account recovery steps.",
        },
      },
      {
        question: { ar: "هل بيانات مشروعي وملفاتي آمنة؟", en: "Are my project data and files safe?" },
        answer: {
          ar: "نعمل على حماية بيانات العملاء من خلال تطبيق ضوابط الوصول والصلاحيات المناسبة، مع تخصيص بيانات كل عميل لحسابه ومشروعاته.",
          en: "We protect client data with appropriate access controls and permissions, and each client's data is tied to their own account and projects.",
        },
      },
      {
        question: { ar: "هل يمكنني امتلاك حساب لمتابعة أكثر من مشروع؟", en: "Can one account follow more than one project?" },
        answer: {
          ar: "نعم، يمكنك إدارة ومتابعة جميع المشروعات المرتبطة بحسابك من خلال بوابة العميل.",
          en: "Yes. You can manage and follow every project linked to your account from the client portal.",
        },
      },
    ],
  },
  {
    slug: "at-point",
    icon: "coins",
    name: { ar: "نظام AT_POINT", en: "AT_POINT system" },
    faqs: [
      {
        featured: true,
        question: { ar: "ما هو نظام AT_POINT؟", en: "What is AT_POINT?" },
        answer: {
          ar: "هو نظام نقاط ومكافآت داخل منصة AT_PLUS_1، يتيح للمستخدمين جمع النقاط والاستفادة من المزايا والخدمات المؤهلة وفقًا لقواعد النظام.",
          en: "It is the points and rewards system inside AT_PLUS_1. It lets users collect points and benefit from eligible perks and services according to the system's rules.",
        },
      },
      {
        question: { ar: "كيف يمكنني الحصول على النقاط؟", en: "How do I earn points?" },
        answer: {
          ar: "يمكن الحصول على النقاط من خلال المكافآت والعروض والأنشطة المؤهلة التي تحددها المنصة، مثل مكافآت الترحيب والإحالات عند توفرها.",
          en: "Points are earned through the rewards, offers and eligible activities the platform defines, such as welcome bonuses and referrals when available.",
        },
      },
      {
        question: { ar: "هل يمكنني استخدام النقاط للحصول على خدمات؟", en: "Can I use points to get services?" },
        answer: {
          ar: "نعم، يمكن استخدام النقاط في الخدمات المؤهلة والمتاحة ضمن نظام AT_POINT، وفقًا لشروط الاستبدال الموضحة بالمنصة.",
          en: "Yes. Points can be used for the eligible services available in AT_POINT, according to the redemption terms shown on the platform.",
        },
      },
      {
        question: { ar: "كيف أعرف رصيد نقاطي؟", en: "How do I check my points balance?" },
        answer: {
          ar: "يمكنك معرفة رصيدك الحالي وسجل الإضافات والخصومات من قسم AT_POINT داخل حسابك.",
          en: "You can see your current balance and the history of points added and deducted in the AT_POINT section of your account.",
        },
      },
    ],
  },
  {
    slug: "support",
    icon: "headset",
    name: { ar: "الدعم والتواصل", en: "Support & contact" },
    faqs: [
      {
        question: { ar: "كيف يمكنني التواصل مع الدعم الفني؟", en: "How do I contact technical support?" },
        answer: {
          ar: "يمكنك مراسلتنا من قسم «الدعم الفني» أو «المحادثات» داخل حسابك، وتوضيح المشكلة، ثم متابعة الردود من نفس المكان.",
          en: "Write to us from the “Support” or “Messages” section of your account, describe the problem, then follow the replies in the same place.",
        },
      },
      {
        question: { ar: "ماذا أفعل إذا واجهت مشكلة في موقعي بعد التسليم؟", en: "What if I have a problem with my site after delivery?" },
        answer: {
          ar: "يمكنك التواصل مع فريق الدعم الفني وتوضيح المشكلة، وسيتم مراجعتها وتحديد الإجراء المناسب وفقًا لنطاق الدعم المتفق عليه.",
          en: "Contact the support team and describe the problem. It will be reviewed and the right action decided according to the agreed scope of support.",
        },
      },
      {
        question: { ar: "هل يمكنني إلغاء طلبي؟", en: "Can I cancel my request?" },
        answer: {
          ar: "يمكنك تقديم طلب إلغاء من خلال التواصل مع الإدارة، وتتم مراجعة الطلب وفقًا لحالة المشروع وشروط الاتفاق وسياسة الإلغاء والاسترداد المعتمدة.",
          en: "You can ask to cancel by contacting the management. The request is reviewed according to the project's status, the terms of the agreement and the approved cancellation and refund policy.",
        },
      },
    ],
  },
];
