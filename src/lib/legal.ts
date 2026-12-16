import type { L } from "./preferences";

const l = (ar: string, en: string): L => ({ ar, en });

export type LegalDoc = {
  slug: string;
  title: L;
  intro: L;
  sections: { heading: L; body: L }[];
};

export const LEGAL_UPDATED = l("آخر تحديث: ديسمبر 2026", "Last updated: December 2026");

export const LEGAL_DOCS: LegalDoc[] = [
  {
    slug: "terms",
    title: l("الشروط والأحكام", "Terms & Conditions"),
    intro: l(
      "تنظّم هذه الشروط استخدامك لمنصة AT_PLUS_1 وخدماتها. باستخدامك للمنصة أو طلبك لأي خدمة فأنت توافق عليها.",
      "These terms govern your use of the AT_PLUS_1 platform and its services. By using the platform or ordering a service you agree to them.",
    ),
    sections: [
      {
        heading: l("استخدام المنصة", "Using the platform"),
        body: l(
          "يجب أن تكون البيانات التي تقدمها عند إنشاء الحساب أو إرسال الطلبات صحيحة ومحدثة، وأنت مسؤول عن سرية بيانات دخولك.",
          "The information you provide when creating an account or sending requests must be accurate and current, and you are responsible for keeping your login details confidential.",
        ),
      },
      {
        heading: l("الطلبات وعروض الأسعار", "Requests and quotes"),
        body: l(
          "إرسال الطلب لا يُعد تعاقدًا. يبدأ العمل بعد مراجعة الطلب وموافقتك على عرض السعر ونطاق العمل وسداد الدفعة المتفق عليها.",
          "Sending a request is not a contract. Work begins after the request is reviewed, you approve the quote and scope, and the agreed payment is made.",
        ),
      },
      {
        heading: l("الملكية الفكرية", "Intellectual property"),
        body: l(
          "تنتقل إليك ملكية المخرجات النهائية بعد سداد كامل المستحقات. تحتفظ AT_PLUS_1 بحق عرض العمل ضمن أعمالها السابقة ما لم يُتفق على غير ذلك كتابةً.",
          "Ownership of the final deliverables transfers to you once the project is paid in full. AT_PLUS_1 may show the work in its portfolio unless agreed otherwise in writing.",
        ),
      },
      {
        heading: l("مسؤولية العميل", "Client responsibilities"),
        body: l(
          "يلتزم العميل بتوفير المحتوى والمواد المطلوبة في الوقت المناسب، وبأن يملك حق استخدام كل ما يقدمه من نصوص وصور وعلامات.",
          "The client provides the required content and materials on time and confirms they have the right to use all text, images and marks they supply.",
        ),
      },
      {
        heading: l("تعديل الشروط", "Changes to these terms"),
        body: l(
          "قد نحدّث هذه الشروط من وقت لآخر، ويسري التحديث من تاريخ نشره على هذه الصفحة.",
          "We may update these terms from time to time; updates take effect when published on this page.",
        ),
      },
    ],
  },
  {
    slug: "privacy",
    title: l("سياسة الخصوصية", "Privacy Policy"),
    intro: l(
      "نحترم خصوصيتك. توضح هذه السياسة البيانات التي نجمعها وكيف نستخدمها ونحميها.",
      "We respect your privacy. This policy explains what data we collect and how we use and protect it.",
    ),
    sections: [
      {
        heading: l("البيانات التي نجمعها", "Data we collect"),
        body: l(
          "نجمع البيانات التي تقدمها بنفسك مثل الاسم والبريد الإلكتروني ورقم الهاتف وتفاصيل طلبك، إضافة إلى بيانات حسابك عند التسجيل.",
          "We collect the data you give us, such as your name, email, phone number and request details, plus your account details when you sign up.",
        ),
      },
      {
        heading: l("كيف نستخدم بياناتك", "How we use your data"),
        body: l(
          "نستخدم بياناتك للرد على استفساراتك، وإعداد عروض الأسعار، وتنفيذ المشروعات، وإرسال التحديثات المتعلقة بطلبك.",
          "We use your data to answer your enquiries, prepare quotes, deliver projects and send updates about your request.",
        ),
      },
      {
        heading: l("مشاركة البيانات", "Sharing data"),
        body: l(
          "لا نبيع بياناتك. قد نشاركها فقط مع مزودي الخدمات اللازمين لتشغيل المنصة أو عند وجود التزام قانوني.",
          "We do not sell your data. We share it only with service providers needed to run the platform or when legally required.",
        ),
      },
      {
        heading: l("حقوقك", "Your rights"),
        body: l(
          "يمكنك طلب الاطلاع على بياناتك أو تصحيحها أو حذفها بمراسلتنا عبر البريد الرسمي.",
          "You can ask to access, correct or delete your data by emailing us at our official address.",
        ),
      },
    ],
  },
  {
    slug: "payment",
    title: l("سياسة الدفع", "Payment Policy"),
    intro: l(
      "توضح هذه السياسة طريقة سداد قيمة الخدمات والمشروعات.",
      "This policy explains how services and projects are paid for.",
    ),
    sections: [
      {
        heading: l("الدفعات", "Instalments"),
        body: l(
          "تُسدد قيمة المشروع على دفعات يحددها عرض السعر، وتبدأ عادةً بدفعة مقدمة قبل بدء التنفيذ ودفعة نهائية قبل التسليم.",
          "Projects are paid in instalments set out in the quote, usually a deposit before work starts and a final payment before delivery.",
        ),
      },
      {
        heading: l("الباقات والمشروعات المخصصة", "Plans and custom projects"),
        body: l(
          "أسعار الباقات المعلنة هي أسعار بداية. المشروعات المخصصة تُحدد تكلفتها بعد مراجعة المتطلبات وإرسال عرض السعر.",
          "Published plan prices are starting prices. Custom projects are priced after the requirements are reviewed and a quote is sent.",
        ),
      },
      {
        heading: l("التأخر في السداد", "Late payment"),
        body: l(
          "قد يتوقف العمل مؤقتًا عند التأخر في سداد دفعة مستحقة، ويُستأنف بعد السداد مع تعديل الجدول الزمني.",
          "Work may pause if a due payment is late and resumes once it is paid, with the timeline adjusted.",
        ),
      },
    ],
  },
  {
    slug: "refund",
    title: l("سياسة الإلغاء والاسترداد", "Cancellation & Refund Policy"),
    intro: l(
      "نسعى لرضاك التام، وتوضح هذه السياسة ما يحدث عند إلغاء الطلب.",
      "We aim for your full satisfaction; this policy explains what happens when a request is cancelled.",
    ),
    sections: [
      {
        heading: l("الإلغاء قبل بدء العمل", "Cancelling before work starts"),
        body: l(
          "يمكنك إلغاء الطلب قبل بدء التنفيذ واسترداد ما دفعته بعد خصم أي رسوم تحويل.",
          "You can cancel before work starts and get back what you paid, less any transfer fees.",
        ),
      },
      {
        heading: l("الإلغاء بعد بدء العمل", "Cancelling after work starts"),
        body: l(
          "عند الإلغاء بعد بدء التنفيذ تُحتسب قيمة ما تم إنجازه من مراحل، ويُسترد المتبقي إن وُجد.",
          "If you cancel after work has started, completed stages are charged and any remainder is refunded.",
        ),
      },
      {
        heading: l("بعد التسليم", "After delivery"),
        body: l(
          "لا يمكن استرداد قيمة المشروع بعد التسليم النهائي والموافقة عليه.",
          "A project cannot be refunded after final delivery and approval.",
        ),
      },
    ],
  },
  {
    slug: "revisions",
    title: l("سياسة التعديلات", "Revisions Policy"),
    intro: l(
      "توضح هذه السياسة كيفية طلب التعديلات وحدودها في كل مشروع.",
      "This policy explains how revisions are requested and what each project includes.",
    ),
    sections: [
      {
        heading: l("جولات التعديل", "Revision rounds"),
        body: l(
          "تتضمن كل باقة عددًا محددًا من جولات التعديل. تُرسل ملاحظاتك مجمعة في كل جولة لضمان سرعة التنفيذ.",
          "Each plan includes a set number of revision rounds. Send your notes together in each round so they can be done quickly.",
        ),
      },
      {
        heading: l("حدود التعديلات", "What counts as a revision"),
        body: l(
          "التعديلات تشمل تحسينات على ما تم الاتفاق عليه. إضافة صفحات أو مزايا جديدة تُعد عملًا إضافيًا يُسعَّر منفصلًا.",
          "Revisions cover refinements to what was agreed. New pages or features are additional work quoted separately.",
        ),
      },
      {
        heading: l("بعد التسليم", "After delivery"),
        body: l(
          "خلال فترة الدعم نصلح أي خلل في العمل المسلَّم دون مقابل.",
          "During the support period we fix any defect in the delivered work at no charge.",
        ),
      },
    ],
  },
  {
    slug: "delivery",
    title: l("سياسة التسليم", "Delivery Policy"),
    intro: l(
      "توضح هذه السياسة كيف ومتى تستلم مشروعك.",
      "This policy explains how and when you receive your project.",
    ),
    sections: [
      {
        heading: l("المدة الزمنية", "Timeline"),
        body: l(
          "تُحدد مدة التنفيذ في عرض السعر وتبدأ من تاريخ استلام الدفعة المقدمة والمحتوى المطلوب.",
          "The timeline is set in the quote and starts when the deposit and required content are received.",
        ),
      },
      {
        heading: l("التأخير", "Delays"),
        body: l(
          "تأخر العميل في تقديم المحتوى أو الموافقات يمدد الجدول الزمني بالمدة نفسها.",
          "Client delays in providing content or approvals extend the timeline by the same amount.",
        ),
      },
      {
        heading: l("التسليم النهائي", "Final delivery"),
        body: l(
          "بعد موافقتك وسداد الدفعة النهائية نسلّمك الموقع وبيانات الدخول والملفات المتفق عليها.",
          "After your approval and the final payment, we hand over the site, access details and the agreed files.",
        ),
      },
    ],
  },
];

export function findLegalDoc(slug: string) {
  return LEGAL_DOCS.find((d) => d.slug === slug);
}
