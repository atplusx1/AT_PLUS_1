import type { L } from "./preferences";

// Status values stored in the database, with the labels shown to people.
export const REQUEST_STATUSES = ["new", "under_review", "quoted", "approved", "rejected", "converted"] as const;
export const PROJECT_STATUSES = ["waiting_start", "in_progress", "in_review", "delivered", "completed", "on_hold"] as const;
export const PAYMENT_STATUSES = ["pending_payment", "paid", "rejected", "refunded"] as const;
export const REVISION_STATUSES = ["pending", "in_progress", "done", "rejected"] as const;
export const PAYMENT_METHODS = ["bank_transfer", "instapay", "vodafone_cash", "cash", "other"] as const;

const LABELS: Record<string, L> = {
  new: { ar: "جديد", en: "New" },
  under_review: { ar: "قيد المراجعة", en: "Under review" },
  quoted: { ar: "تم إرسال عرض السعر", en: "Quoted" },
  approved: { ar: "مقبول", en: "Approved" },
  rejected: { ar: "مرفوض", en: "Rejected" },
  converted: { ar: "تحوّل إلى مشروع", en: "Converted to project" },
  waiting_start: { ar: "بانتظار البدء", en: "Waiting to start" },
  in_progress: { ar: "قيد التنفيذ", en: "In progress" },
  in_review: { ar: "قيد مراجعة العميل", en: "In client review" },
  delivered: { ar: "تم التسليم", en: "Delivered" },
  completed: { ar: "مكتمل", en: "Completed" },
  on_hold: { ar: "متوقف مؤقتًا", en: "On hold" },
  pending_payment: { ar: "بانتظار الدفع", en: "Awaiting payment" },
  paid: { ar: "مدفوع", en: "Paid" },
  refunded: { ar: "مُسترد", en: "Refunded" },
  pending: { ar: "قيد الانتظار", en: "Pending" },
  done: { ar: "تم التنفيذ", en: "Done" },
  active: { ar: "نشط", en: "Active" },
  suspended: { ar: "موقوف", en: "Suspended" },
  draft: { ar: "نسخة أولية", en: "Draft" },
  final: { ar: "نسخة نهائية", en: "Final" },
  bank_transfer: { ar: "تحويل بنكي", en: "Bank transfer" },
  instapay: { ar: "إنستاباي", en: "InstaPay" },
  vodafone_cash: { ar: "فودافون كاش", en: "Vodafone Cash" },
  cash: { ar: "نقدًا", en: "Cash" },
  other: { ar: "أخرى", en: "Other" },
  website: { ar: "موقع إلكتروني", en: "Website" },
  ecommerce: { ar: "متجر إلكتروني", en: "E-commerce" },
  landing_page: { ar: "صفحة هبوط", en: "Landing page" },
  ui_ux: { ar: "تصميم واجهات", en: "UI/UX design" },
  web_app: { ar: "تطبيق ويب أو نظام", en: "Web app or system" },
  maintenance: { ar: "صيانة وتطوير", en: "Maintenance" },
};

/** The label for a stored value; an unknown value is shown as it is. */
export function statusLabel(value: string | null | undefined): L {
  if (!value) return { ar: "", en: "" };
  return LABELS[value] ?? { ar: value, en: value };
}
