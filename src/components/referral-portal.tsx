import { Check, Copy, Eye, Gift, Hourglass, Send, Share2, UserCheck } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { usePrefs } from "@/lib/preferences";
import { inviteLink, loadInviteOverview, referralReason, referralStatus, renewInviteCode, SHARE_SOURCES, shareUrl, type InviteOverview } from "@/lib/referrals";
import { card, outline, primary } from "./portal-sections";
import { ActionStatus, chip, Empty, num, usePointsAction, useWhen } from "./points-shared";

const SHARE_LABELS = { whatsapp: "WhatsApp", telegram: "Telegram", facebook: "Facebook" } as const;
const tone: Record<string, string> = {
  approved: "bg-emerald-400/10 text-emerald-200",
  pending: "bg-amber-400/10 text-amber-200",
  awaiting: "bg-amber-400/10 text-amber-200",
  rejected: "bg-red-400/10 text-red-200",
};

export function InviteSection() {
  const { tr, pick } = usePrefs();
  const when = useWhen();
  const [data, setData] = useState<InviteOverview | null>(null);
  const [failed, setFailed] = useState(false);
  const [copied, setCopied] = useState(false);
  const reload = useCallback(() => {
    loadInviteOverview()
      .then((next) => {
        setData(next);
        setFailed(false);
      })
      .catch((cause: unknown) => {
        console.error("[referrals] failed to load", cause);
        setFailed(true);
      });
  }, []);
  useEffect(reload, [reload]);
  const action = usePointsAction(reload);

  if (failed && !data)
    return (
      <section className={card}>
        <p className="text-sm text-red-200">{tr("تعذّر تحميل بيانات الدعوات.", "Could not load your invites.")}</p>
        <button onClick={reload} className={`${outline} mt-4`}>{tr("إعادة المحاولة", "Retry")}</button>
      </section>
    );
  if (!data) return <p className="p-8 text-center text-sm text-slate-400">{tr("جارٍ التحميل...", "Loading...")}</p>;

  const origin = window.location.origin;
  const link = inviteLink(origin, data.code);
  const expired = data.expires_at !== null && Date.parse(data.expires_at) <= Date.now();
  const usable = data.enabled && data.code_active && !expired;
  const message = tr("سجّل في AT_PLUS_1 من رابط دعوتي:", "Join AT_PLUS_1 through my invite link:");
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(inviteLink(origin, data.code));
      setCopied(true);
    } catch (cause) {
      console.error("[referrals] copy failed", cause);
    }
  };
  const shareAny = async () => {
    try {
      await navigator.share({ title: "AT_PLUS_1", text: message, url: link });
    } catch {
      void copy(); // sharing is unavailable or was cancelled: the link is copied instead
    }
  };
  const stats = [
    [Eye, tr("زيارات الرابط", "Link visits"), data.visits],
    [UserCheck, tr("تسجيلات ناجحة", "Successful sign-ups"), data.approved],
    [Hourglass, tr("إحالات قيد المراجعة", "Referrals under review"), data.pending],
    [Gift, tr("إجمالي نقاط الإحالة", "Referral points earned"), data.points_total],
  ] as const;
  const terms = pick({ ar: data.terms_ar ?? data.terms_en ?? "", en: data.terms_en ?? data.terms_ar ?? "" });

  return (
    <div className="mx-auto grid max-w-[1500px] gap-5">
      <section className={card}>
        <h2 className="text-xl font-bold">{tr("ادعُ واكسب", "Invite & Earn")}</h2>
        <p className="mt-2 text-sm text-slate-400">
          {data.inviter_points > 0
            ? tr(`شارك رابط دعوتك، واحصل على ${num(data.inviter_points)} نقطة عن كل شخص جديد ينشئ حسابًا من خلاله.`, `Share your invite link and get ${num(data.inviter_points)} points for every new person who creates an account through it.`)
            : tr("شارك رابط دعوتك مع أصدقائك.", "Share your invite link with your friends.")}
        </p>
        {!data.enabled ? <p role="status" className="mt-3 rounded-xl border border-amber-400/20 bg-amber-400/5 p-3 text-sm text-amber-200">{tr("نظام الإحالات متوقف حاليًا.", "The referral system is switched off right now.")}</p> : null}
        {data.enabled && !data.code_active ? <p role="status" className="mt-3 rounded-xl border border-amber-400/20 bg-amber-400/5 p-3 text-sm text-amber-200">{tr("رابط الدعوة الخاص بك متوقف. تواصل مع الدعم.", "Your invite link is switched off. Contact support.")}</p> : null}
        <div className="mt-4 grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto]">
          <p dir="ltr" data-testid="invite-link" className={`truncate rounded-xl border border-white/10 bg-[#0d1120] px-3 py-3 text-sm ${usable ? "" : "text-slate-500 line-through"}`}>{link}</p>
          <button onClick={() => void copy()} disabled={!usable} className={primary}>
            {copied ? <Check className="size-4" /> : <Copy className="size-4" />}
            {copied ? tr("تم نسخ الرابط", "Link copied") : tr("نسخ الرابط", "Copy link")}
          </button>
        </div>
        {data.expires_at ? (
          <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-slate-400">
            <span>{expired ? tr("انتهت صلاحية هذا الرابط.", "This link has expired.") : `${tr("صالح حتى", "Valid until")} ${when(data.expires_at)}`}</span>
            {expired && data.enabled && data.code_active ? (
              <button disabled={action.busy} onClick={() => void action.run(() => renewInviteCode().then(() => undefined), { ar: "تم إنشاء رابط دعوة جديد.", en: "A new invite link was created." })} className="text-[#86e2ff] underline">
                {tr("إنشاء رابط جديد", "Create a new link")}
              </button>
            ) : null}
          </div>
        ) : null}
        {usable ? (
          <div className="mt-4 flex flex-wrap gap-2">
            {SHARE_SOURCES.map((source) => (
              <a key={source} href={shareUrl(source, inviteLink(origin, data.code, source), message)} target="_blank" rel="noreferrer" className={outline}>
                <Send className="size-4" /> {SHARE_LABELS[source]}
              </a>
            ))}
            <button onClick={() => void shareAny()} className={outline}>
              <Share2 className="size-4" /> {tr("وسيلة أخرى", "Other")}
            </button>
          </div>
        ) : null}
        <div className="mt-3"><ActionStatus action={action} /></div>
      </section>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map(([Icon, label, value]) => (
          <div key={label} className="rounded-2xl border border-white/[0.07] bg-white/[0.025] p-4">
            <Icon className="size-5 text-[#86e2ff]" aria-hidden="true" />
            <p className="mt-2 text-2xl font-extrabold" dir="ltr">{num(value)}</p>
            <p className="mt-1 text-xs text-slate-400">{label}</p>
          </div>
        ))}
      </div>

      <section className={card}>
        <h2 className="text-lg font-bold">{tr("الأشخاص الذين دعوتهم", "People you invited")}</h2>
        <div className="mt-4 space-y-2">
          {data.items.length === 0 ? <Empty>{tr("لم يسجّل أحد من رابطك بعد.", "Nobody has signed up through your link yet.")}</Empty> : null}
          {data.items.map((item) => {
            const reason = item.status === "approved" ? null : referralReason(item.reason);
            return (
              <div key={item.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-xl border border-white/[0.06] bg-[#0d1120] p-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold" dir="auto">{item.name || tr("عميل جديد", "New customer")}</p>
                  <p className="mt-1 text-xs text-slate-400">{when(item.registered_at)}{reason ? ` · ${pick(reason)}` : ""}</p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  {item.status === "approved" && item.points > 0 ? <span className="text-sm font-bold text-[#7df1ff]" dir="ltr">+{num(item.points)}</span> : null}
                  <span className={`${chip} ${tone[item.status] ?? "bg-white/[0.06]"}`}>{pick(referralStatus(item.status))}</span>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section className={card}>
        <h2 className="text-lg font-bold">{tr("شروط الحصول على المكافآت", "How rewards are earned")}</h2>
        <ul className="mt-3 list-disc space-y-2 ps-5 text-sm text-slate-300">
          <li>{tr("زيارة الرابط أو الضغط عليه لا تمنح أي نقاط.", "Visiting or clicking the link gives no points.")}</li>
          <li>{tr("بدء التسجيل دون إكماله لا يمنح أي نقاط.", "Starting to sign up without finishing gives no points.")}</li>
          <li>{tr("تُحتسب الإحالة فقط بعد أن ينشئ الشخص المدعو حسابًا جديدًا بنجاح من خلال رابطك.", "A referral counts only after the invited person successfully creates a new account through your link.")}</li>
          {data.require_confirmed ? <li>{tr("يجب أن يؤكد الشخص المدعو بريده الإلكتروني أو رقم هاتفه.", "The invited person must confirm their email or phone number.")}</li> : null}
          {data.manual_review ? <li>{tr("تراجع الإدارة كل إحالة قبل إضافة النقاط.", "The team reviews each referral before points are added.")}</li> : null}
          <li>{tr("لا تُحتسب الحسابات القديمة، ولا دعوتك لنفسك، ولا تُحتسب الإحالة نفسها أكثر من مرة.", "Existing accounts, inviting yourself and repeated referrals are not counted.")}</li>
          {data.max_per_user !== null ? <li>{tr(`الحد الأقصى ${num(data.max_per_user)} إحالة لكل عميل.`, `At most ${num(data.max_per_user)} referrals per customer.`)}</li> : null}
          {data.welcome_points > 0 ? <li>{tr(`يحصل العميل الجديد على ${num(data.welcome_points)} نقطة ترحيبية.`, `The new customer gets ${num(data.welcome_points)} welcome points.`)}</li> : null}
          {data.first_purchase_points > 0 ? <li>{tr(`مكافأة إضافية ${num(data.first_purchase_points)} نقطة عند أول عملية شراء ناجحة للعميل المدعو.`, `An extra ${num(data.first_purchase_points)} points on the invited customer's first successful purchase.`)}</li> : null}
        </ul>
        {terms ? <p className="mt-4 whitespace-pre-line rounded-xl bg-white/[0.03] p-4 text-sm text-slate-300">{terms}</p> : null}
      </section>
    </div>
  );
}
