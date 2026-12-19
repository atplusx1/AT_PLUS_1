import { Link } from "@tanstack/react-router";
import {
  Check,
  ClipboardCheck,
  Copy,
  Flag,
  Headset,
  History,
  LogIn,
  Maximize2,
  RotateCcw,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
  SquarePen,
  ThumbsDown,
  ThumbsUp,
  Trash2,
  TriangleAlert,
  X,
} from "lucide-react";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import ReactMarkdown from "react-markdown";
import {
  AssistantError,
  askAssistant,
  confirmAssistantAction,
  deleteConversation,
  listConversations,
  loadAssistantConfig,
  loadConversationMessages,
  sendFeedback,
  type AssistantAction,
  type AssistantConfig,
  type AssistantFailure,
  type AssistantMode,
  type AssistantRole,
  type AssistantUsage,
  type ConversationSummary,
  type Rating,
} from "@/lib/assistant";
import { useSession } from "@/lib/auth";
import { usePrefs } from "@/lib/preferences";

type ChatMessage = {
  id: string;
  role: AssistantRole;
  content: string;
  at: number;
  /** The saved message's id; feedback and confirmations need it. */
  serverId?: string;
  action?: AssistantAction;
  rating?: Rating;
};
type Status = "online" | "thinking" | "typing";

type AssistantState = {
  signedIn: boolean;
  userInitial: string;
  messages: ChatMessage[];
  status: Status;
  typingId: string | null;
  failure: AssistantFailure | null;
  usage: AssistantUsage | null;
  config: AssistantConfig | null;
  mode: AssistantMode;
  conversationId: string | null;
  setMode: (mode: AssistantMode) => void;
  send: (text: string) => void;
  retry: () => void;
  reset: () => void;
  finishTyping: () => void;
  openConversation: (id: string) => Promise<void>;
  confirmAction: (localId: string) => Promise<void>;
  rate: (localId: string, rating: Rating, comment?: string) => Promise<void>;
  pageOpen: boolean;
  setPageOpen: (open: boolean) => void;
};

const AssistantContext = createContext<AssistantState | null>(null);
const newId = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
const storageKey = (userId: string) => `atp1-assistant-${userId}`;

export function AssistantProvider({ children }: { children: ReactNode }) {
  const { session } = useSession();
  const { lang } = usePrefs();
  const userId = session?.user.id ?? null;
  const token = session?.access_token ?? null;
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [mode, setModeState] = useState<AssistantMode>("client");
  const [status, setStatus] = useState<Status>("online");
  const [typingId, setTypingId] = useState<string | null>(null);
  const [failure, setFailure] = useState<AssistantFailure | null>(null);
  const [usage, setUsage] = useState<AssistantUsage | null>(null);
  const [config, setConfig] = useState<AssistantConfig | null>(null);
  const [pageOpen, setPageOpen] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  // The conversation follows the signed-in user and survives a reload of the tab.
  useEffect(() => {
    abortRef.current?.abort();
    setStatus("online");
    setTypingId(null);
    setFailure(null);
    setUsage(null);
    setConfig(null);
    setConversationId(null);
    setModeState("client");
    if (!userId) {
      setMessages([]);
      return;
    }
    try {
      const saved = JSON.parse(sessionStorage.getItem(storageKey(userId)) ?? "null") as {
        id?: string | null;
        mode?: AssistantMode;
        messages?: ChatMessage[];
      } | null;
      setMessages(Array.isArray(saved?.messages) ? saved.messages : []);
      setConversationId(typeof saved?.id === "string" ? saved.id : null);
      setModeState(saved?.mode === "admin" ? "admin" : "client");
    } catch {
      setMessages([]);
    }
    let cancelled = false;
    loadAssistantConfig()
      .then((loaded) => {
        if (cancelled || !loaded) return;
        setConfig(loaded);
        setUsage((current) => current ?? loaded.usage);
        if (!loaded.isAdmin) setModeState("client");
      })
      .catch((error: unknown) => console.error("[assistant] failed to load settings", error));
    return () => {
      cancelled = true;
    };
  }, [userId]);

  useEffect(() => {
    if (!userId) return;
    try {
      sessionStorage.setItem(storageKey(userId), JSON.stringify({ id: conversationId, mode, messages }));
    } catch {
      // storage unavailable
    }
  }, [conversationId, messages, mode, userId]);

  const request = useCallback(
    async (message: string) => {
      if (!token) return;
      const controller = new AbortController();
      abortRef.current = controller;
      setFailure(null);
      setStatus("thinking");
      try {
        const result = await askAssistant({ token, lang, mode, message, conversationId, signal: controller.signal });
        const reply: ChatMessage = {
          id: newId(),
          role: "assistant",
          content: result.reply,
          at: Date.now(),
          ...(result.messageId ? { serverId: result.messageId } : {}),
          ...(result.action ? { action: result.action } : {}),
        };
        if (result.conversationId) setConversationId(result.conversationId);
        setMessages((current) => [...current, reply]);
        if (result.usage) setUsage(result.usage);
        setTypingId(reply.id);
        setStatus("typing");
      } catch (error) {
        if (controller.signal.aborted) return;
        setFailure(error instanceof AssistantError ? error.kind : "server");
        setStatus("online");
      }
    },
    [conversationId, lang, mode, token],
  );

  const send = useCallback(
    (value: string) => {
      const content = value.trim();
      if (!content || status !== "online" || !token) return;
      setMessages((current) => [...current, { id: newId(), role: "user", content, at: Date.now() }]);
      void request(content);
    },
    [request, status, token],
  );

  const retry = useCallback(() => {
    const last = messages[messages.length - 1];
    if (status === "online" && last?.role === "user") void request(last.content);
  }, [messages, request, status]);

  const reset = useCallback(() => {
    abortRef.current?.abort();
    setMessages([]);
    setConversationId(null);
    setFailure(null);
    setTypingId(null);
    setStatus("online");
  }, []);

  const setMode = useCallback(
    (next: AssistantMode) => {
      if (next === "admin" && !config?.isAdmin) return;
      reset();
      setModeState(next);
    },
    [config?.isAdmin, reset],
  );

  const finishTyping = useCallback(() => {
    setTypingId(null);
    setStatus("online");
  }, []);

  const openConversation = useCallback(async (id: string) => {
    abortRef.current?.abort();
    const stored = await loadConversationMessages(id);
    setMessages(
      stored.map((m) => ({
        id: m.id,
        role: m.role,
        content: m.content,
        at: m.at,
        ...(m.role === "assistant" ? { serverId: m.id } : {}),
        ...(m.action ? { action: m.action } : {}),
      })),
    );
    setConversationId(id);
    setFailure(null);
    setTypingId(null);
    setStatus("online");
  }, []);

  const confirmAction = useCallback(
    async (localId: string) => {
      const target = messages.find((m) => m.id === localId);
      if (!token || !conversationId || !target?.serverId) return;
      const action = await confirmAssistantAction({ token, conversationId, messageId: target.serverId, lang });
      setMessages((current) => current.map((m) => (m.id === localId ? { ...m, action } : m)));
    },
    [conversationId, lang, messages, token],
  );

  const rate = useCallback(
    async (localId: string, rating: Rating, comment?: string) => {
      const target = messages.find((m) => m.id === localId);
      if (!conversationId || !target?.serverId) return;
      await sendFeedback({ messageId: target.serverId, conversationId, rating, ...(comment ? { comment } : {}) });
      setMessages((current) => current.map((m) => (m.id === localId ? { ...m, rating } : m)));
    },
    [conversationId, messages],
  );

  const displayName =
    typeof session?.user.user_metadata["full_name"] === "string"
      ? session.user.user_metadata["full_name"]
      : (session?.user.email ?? "");

  const value = useMemo<AssistantState>(
    () => ({
      signedIn: Boolean(token),
      userInitial: displayName.trim().charAt(0).toUpperCase() || "•",
      messages,
      status,
      typingId,
      failure,
      usage,
      config,
      mode,
      conversationId,
      setMode,
      send,
      retry,
      reset,
      finishTyping,
      openConversation,
      confirmAction,
      rate,
      pageOpen,
      setPageOpen,
    }),
    [config, confirmAction, conversationId, displayName, failure, finishTyping, messages, mode, openConversation, pageOpen, rate, reset, retry, send, setMode, status, token, typingId, usage],
  );

  return <AssistantContext.Provider value={value}>{children}</AssistantContext.Provider>;
}

function useAssistant() {
  const value = useContext(AssistantContext);
  if (!value) throw new Error("AssistantProvider is missing");
  return value;
}

/** The glowing AT Assistant mark. */
export function AssistantOrb({ className = "size-10", active = false }: { className?: string; active?: boolean }) {
  return (
    <span className={`relative grid shrink-0 place-items-center ${className}`}>
      <span
        className={`absolute inset-0 rounded-full bg-[conic-gradient(from_140deg,#7c5cff,#38d6ff,#b06bff,#7c5cff)] blur-[6px] ${active ? "animate-spin opacity-90 [animation-duration:2.4s]" : "animate-glow opacity-60"}`}
      />
      <span className="absolute inset-0 rounded-full bg-[conic-gradient(from_140deg,#7c5cff,#38d6ff,#b06bff,#7c5cff)]" />
      <span className="absolute inset-[2px] rounded-full bg-[#0a0d1c]" />
      <Sparkles className="relative size-[46%] text-[#9fe8ff]" strokeWidth={2.2} />
    </span>
  );
}

function StatusLine({ status }: { status: Status }) {
  const { tr } = usePrefs();
  const label =
    status === "thinking" ? tr("يفكّر…", "Thinking…") : status === "typing" ? tr("يكتب…", "Typing…") : tr("متصل", "Online");
  const dot = status === "online" ? "bg-emerald-400" : status === "thinking" ? "bg-[#b79cff]" : "bg-[#5fe0ff]";
  return (
    <span data-testid="assistant-status" className="flex items-center gap-1.5 text-[11px] text-slate-400">
      <span className={`size-1.5 rounded-full ${dot} ${status === "online" ? "" : "animate-pulse"}`} />
      {label}
    </span>
  );
}

const markdownParts = {
  p: (props: { children?: ReactNode }) => <p className="my-1.5 first:mt-0 last:mb-0">{props.children}</p>,
  ul: (props: { children?: ReactNode }) => <ul className="my-1.5 list-disc space-y-1 ps-5">{props.children}</ul>,
  ol: (props: { children?: ReactNode }) => <ol className="my-1.5 list-decimal space-y-1 ps-5">{props.children}</ol>,
  strong: (props: { children?: ReactNode }) => <strong className="font-bold text-white">{props.children}</strong>,
  h1: (props: { children?: ReactNode }) => <p className="mt-2 mb-1 text-[15px] font-extrabold text-white">{props.children}</p>,
  h2: (props: { children?: ReactNode }) => <p className="mt-2 mb-1 text-[15px] font-extrabold text-white">{props.children}</p>,
  h3: (props: { children?: ReactNode }) => <p className="mt-2 mb-1 font-bold text-white">{props.children}</p>,
  a: (props: { children?: ReactNode; href?: string | undefined }) => (
    <a href={props.href} target="_blank" rel="noreferrer" className="text-[#7fe3ff] underline underline-offset-2">
      {props.children}
    </a>
  ),
  code: (props: { children?: ReactNode }) => (
    <code dir="ltr" className="rounded bg-white/10 px-1 py-0.5 text-[12px]">
      {props.children}
    </code>
  ),
};

/** Reveals a new reply progressively, then reports that typing ended. */
function useTyped(content: string, animate: boolean, onDone: () => void) {
  const [shown, setShown] = useState(animate ? 0 : content.length);
  const doneRef = useRef(onDone);
  doneRef.current = onDone;
  useEffect(() => {
    if (!animate) {
      setShown(content.length);
      return;
    }
    const step = Math.max(2, Math.ceil(content.length / 120));
    const timer = window.setInterval(() => {
      setShown((current) => {
        const next = Math.min(content.length, current + step);
        if (next >= content.length) window.clearInterval(timer);
        return next;
      });
    }, 18);
    return () => window.clearInterval(timer);
  }, [animate, content]);
  useEffect(() => {
    if (animate && shown >= content.length) doneRef.current();
  }, [animate, content.length, shown]);
  return content.slice(0, shown);
}

const clock = (at: number) => new Date(at).toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" });

const listOf = (value: unknown) => (Array.isArray(value) ? value.filter((v): v is string => typeof v === "string" && v.trim() !== "") : []);

/** The request summary the assistant prepared; nothing is created until the client confirms. */
function ActionCard({ message }: { message: ChatMessage }) {
  const { tr } = usePrefs();
  const chat = useAssistant();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const action = message.action;
  if (!action) return null;
  const args = action.args;
  const line = (label: string, value: unknown) =>
    typeof value === "string" && value.trim() ? (
      <p>
        <span className="text-slate-400">{label}: </span>
        {value}
      </p>
    ) : null;
  const pages = listOf(args["pages"]);
  const features = listOf(args["features"]);
  const budget = [args["budget_min"], args["budget_max"]].filter((v) => typeof v === "number").join(" – ");
  const confirm = async () => {
    setBusy(true);
    setError(false);
    try {
      await chat.confirmAction(message.id);
    } catch (cause) {
      console.error("[assistant] confirm failed", cause);
      setError(true);
    } finally {
      setBusy(false);
    }
  };
  return (
    <div data-testid="assistant-action" className="mt-2 rounded-2xl border border-[#38d6ff]/30 bg-[#0c1428] p-3.5 text-[12.5px] leading-6 text-slate-200">
      <div className="mb-1.5 flex items-center gap-2 font-bold text-[#8fe3ff]">
        <ClipboardCheck className="size-4" />
        {tr("ملخص طلب الموقع", "Website request summary")}
      </div>
      {line(tr("العنوان", "Title"), args["title"])}
      {line(tr("نوع الموقع", "Site type"), args["site_type"])}
      {typeof args["description"] === "string" ? <p className="my-1 whitespace-pre-wrap text-slate-300">{args["description"]}</p> : null}
      {pages.length ? line(tr("الصفحات", "Pages"), pages.join("، ")) : null}
      {features.length ? line(tr("المميزات", "Features"), features.join("، ")) : null}
      {line(tr("التصميم", "Design"), args["design"])}
      {line(tr("الموعد", "Deadline"), args["deadline"])}
      {budget ? line(tr("الميزانية", "Budget"), budget) : null}
      {action.status === "done" ? (
        <p role="status" className="mt-2 flex items-center gap-1.5 font-bold text-emerald-300">
          <Check className="size-4" />
          {tr(`تم إنشاء الطلب ${action.request_number ?? ""}. تجده في «طلباتي».`, `Request ${action.request_number ?? ""} was created. Find it under “My requests”.`)}
        </p>
      ) : (
        <button
          type="button"
          onClick={() => void confirm()}
          disabled={busy}
          className="mt-2.5 inline-flex h-9 items-center gap-2 rounded-xl bg-linear-to-r from-[#7c5cff] to-[#38bdf8] px-4 text-[12.5px] font-bold text-white disabled:opacity-50"
        >
          <Check className="size-4" />
          {busy ? tr("جارٍ الإنشاء…", "Creating…") : tr("تأكيد إنشاء الطلب", "Confirm request")}
        </button>
      )}
      {error ? <p role="alert" className="mt-2 text-amber-200">{tr("تعذّر إنشاء الطلب. حاول مرة أخرى.", "Could not create the request. Try again.")}</p> : null}
    </div>
  );
}

function FeedbackRow({ message }: { message: ChatMessage }) {
  const { tr } = usePrefs();
  const chat = useAssistant();
  const [reporting, setReporting] = useState(false);
  const [comment, setComment] = useState("");
  const [failed, setFailed] = useState(false);
  const rate = async (rating: Rating, note?: string) => {
    setFailed(false);
    try {
      await chat.rate(message.id, rating, note);
      setReporting(false);
    } catch (cause) {
      console.error("[assistant] feedback failed", cause);
      setFailed(true);
    }
  };
  const tone = (rating: Rating) =>
    message.rating === rating ? "bg-[#7b61ff]/25 text-[#d6ccff]" : "text-slate-500 hover:bg-white/5 hover:text-slate-200";
  const item = "grid size-7 place-items-center rounded-md transition";
  return (
    <>
      <button type="button" onClick={() => void rate("helpful")} aria-pressed={message.rating === "helpful"} aria-label={tr("إجابة مفيدة", "Helpful answer")} title={tr("إجابة مفيدة", "Helpful answer")} className={`${item} ${tone("helpful")}`}>
        <ThumbsUp className="size-3.5" />
      </button>
      <button type="button" onClick={() => void rate("not_helpful")} aria-pressed={message.rating === "not_helpful"} aria-label={tr("إجابة غير مفيدة", "Not helpful")} title={tr("إجابة غير مفيدة", "Not helpful")} className={`${item} ${tone("not_helpful")}`}>
        <ThumbsDown className="size-3.5" />
      </button>
      <button type="button" onClick={() => setReporting((v) => !v)} aria-pressed={message.rating === "report"} aria-label={tr("الإبلاغ عن مشكلة", "Report a problem")} title={tr("الإبلاغ عن مشكلة", "Report a problem")} className={`${item} ${tone("report")}`}>
        <Flag className="size-3.5" />
      </button>
      {message.rating ? <span role="status" className="text-[11px] text-slate-500">{tr("شكرًا لتقييمك", "Thanks for the feedback")}</span> : null}
      {failed ? <span role="alert" className="text-[11px] text-amber-200">{tr("تعذّر حفظ التقييم", "Could not save feedback")}</span> : null}
      {reporting ? (
        <form
          className="flex w-full items-center gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            void rate("report", comment);
          }}
        >
          <input
            value={comment}
            onChange={(event) => setComment(event.target.value)}
            maxLength={1000}
            aria-label={tr("ما المشكلة؟", "What is wrong?")}
            placeholder={tr("ما المشكلة في هذه الإجابة؟", "What is wrong with this answer?")}
            className="h-8 min-w-0 flex-1 rounded-lg border border-white/10 bg-[#0d1124] px-2.5 text-[12px] outline-hidden focus:border-[#8b6cff]/60"
          />
          <button type="submit" className="h-8 rounded-lg bg-white/10 px-3 text-[12px] font-semibold hover:bg-white/15">
            {tr("إرسال", "Send")}
          </button>
        </form>
      ) : null}
    </>
  );
}

function AiMessage({ message, typing, onDone }: { message: ChatMessage; typing: boolean; onDone: () => void }) {
  const { tr } = usePrefs();
  const [copied, setCopied] = useState(false);
  const visible = useTyped(message.content, typing, onDone);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(message.content);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      // clipboard blocked
    }
  };
  return (
    <div data-testid="assistant-ai" className="flex animate-in items-start gap-2.5 duration-300 fade-in slide-in-from-bottom-2">
      <AssistantOrb className="mt-5 size-8" active={typing} />
      <div className="min-w-0 max-w-[86%]">
        <div className="mb-1 flex items-center gap-2 text-[11px]">
          <span className="font-bold text-[#cbbcff]">AT Assistant</span>
          <span className="rounded-full border border-[#8b6cff]/40 bg-[#7b61ff]/20 px-1.5 py-px text-[9px] font-bold tracking-wide text-[#d6ccff]">
            AI
          </span>
          <span className="text-slate-500">{clock(message.at)}</span>
        </div>
        <div className="rounded-2xl rounded-ss-md border border-[#8b6cff]/30 bg-[#12142b] px-4 py-3 text-[13.5px] leading-7 text-slate-200 shadow-[0_0_24px_-10px_rgba(124,92,255,.7)]">
          <ReactMarkdown components={markdownParts}>{visible}</ReactMarkdown>
        </div>
        {!typing && message.action ? <ActionCard message={message} /> : null}
        {!typing ? (
          <div className="mt-1.5 flex flex-wrap items-center gap-1">
            <button
              type="button"
              onClick={copy}
              className="inline-flex items-center gap-1 rounded-md px-1.5 py-1 text-[11px] text-slate-500 transition hover:bg-white/5 hover:text-slate-200"
            >
              {copied ? <Check className="size-3 text-emerald-400" /> : <Copy className="size-3" />}
              {copied ? tr("تم النسخ", "Copied") : tr("نسخ", "Copy")}
            </button>
            {message.serverId ? <FeedbackRow message={message} /> : null}
          </div>
        ) : null}
      </div>
    </div>
  );
}

function UserMessage({ message, initial }: { message: ChatMessage; initial: string }) {
  const { tr } = usePrefs();
  return (
    <div data-testid="assistant-user" className="flex animate-in flex-row-reverse items-start gap-2.5 duration-300 fade-in slide-in-from-bottom-2">
      <span className="mt-5 grid size-8 shrink-0 place-items-center rounded-full bg-linear-to-br from-[#2bb9de] to-[#3f8cff] text-xs font-bold text-white">
        {initial}
      </span>
      <div className="flex min-w-0 max-w-[82%] flex-col items-end">
        <div className="mb-1 flex items-center gap-2 text-[11px]">
          <span className="text-slate-500">{clock(message.at)}</span>
          <span className="font-bold text-[#8fe3ff]">{tr("أنت", "You")}</span>
        </div>
        <div className="rounded-2xl rounded-se-md bg-linear-to-br from-[#1fa8d6] to-[#2f6fe6] px-4 py-2.5 text-[13.5px] leading-7 whitespace-pre-wrap text-white shadow-[0_8px_24px_-12px_rgba(56,214,255,.8)] [overflow-wrap:anywhere]">
          {message.content}
        </div>
      </div>
    </div>
  );
}

function ThinkingBubble() {
  return (
    <div data-testid="assistant-thinking" className="flex items-center gap-2.5">
      <AssistantOrb className="size-8" active />
      <div className="flex items-center gap-1.5 rounded-2xl border border-[#8b6cff]/30 bg-[#12142b] px-4 py-3.5">
        {[0, 1, 2].map((i) => (
          <span
            key={i}
            className="size-1.5 animate-bounce rounded-full bg-[#b79cff]"
            style={{ animationDelay: `${i * 140}ms` }}
          />
        ))}
      </div>
    </div>
  );
}

function FailureNotice({ kind, onRetry }: { kind: AssistantFailure; onRetry: () => void }) {
  const { tr } = usePrefs();
  const message =
    kind === "limit"
      ? tr(
          "وصلت إلى الحد اليومي لاستخدام المساعد. يمكنك المتابعة غدًا أو التواصل مع فريق الدعم.",
          "You have reached today's assistant limit. You can continue tomorrow or contact support.",
        )
      : kind === "auth"
        ? tr("انتهت جلستك. سجّل الدخول مرة أخرى لمتابعة المحادثة.", "Your session ended. Sign in again to continue.")
        : kind === "disabled"
          ? tr("المساعد غير متاح حاليًا. حاول لاحقًا.", "The assistant is not available right now. Try again later.")
          : kind === "busy"
            ? tr("المساعد مشغول حاليًا بسبب ضغط الاستخدام. أعد المحاولة بعد قليل.", "The assistant is busy right now. Please retry shortly.")
          : kind === "network"
            ? tr("تعذّر الاتصال بالمساعد. تحقق من الإنترنت ثم أعد المحاولة.", "Could not reach the assistant. Check your connection and retry.")
            : tr("تعذّر تشغيل المساعد الآن. أعد المحاولة بعد قليل.", "The assistant could not answer right now. Please retry shortly.");
  return (
    <div
      role="alert"
      data-testid="assistant-error"
      className="flex items-start gap-2.5 rounded-xl border border-amber-400/25 bg-amber-400/[0.07] px-3.5 py-3 text-[12.5px] leading-6 text-amber-100"
    >
      <TriangleAlert className="mt-0.5 size-4 shrink-0 text-amber-300" />
      <div className="min-w-0 flex-1">
        {message}
        {kind !== "limit" && kind !== "auth" ? (
          <button
            type="button"
            onClick={onRetry}
            className="ms-2 inline-flex items-center gap-1 rounded-md border border-amber-300/30 px-2 py-0.5 text-[11.5px] font-semibold text-amber-100 hover:bg-amber-300/10"
          >
            <RotateCcw className="size-3" />
            {tr("إعادة المحاولة", "Retry")}
          </button>
        ) : null}
      </div>
    </div>
  );
}

const SUGGESTIONS: [string, string][] = [
  ["ما هي خدمات AT_PLUS_1؟", "What services does AT_PLUS_1 offer?"],
  ["أريد إنشاء موقع جديد", "I want a new website"],
  ["ما حالة مشروعي الحالية؟", "What is my project's status?"],
  ["أحتاج دعمًا فنيًا", "I need technical support"],
];

function HistoryPanel({ onClose }: { onClose: () => void }) {
  const { tr } = usePrefs();
  const chat = useAssistant();
  const { mode, openConversation, reset, conversationId } = chat;
  const [search, setSearch] = useState("");
  const [items, setItems] = useState<ConversationSummary[] | null>(null);
  const [error, setError] = useState(false);

  const load = useCallback(async (term: string) => {
    try {
      setItems(await listConversations(mode, term));
      setError(false);
    } catch (cause) {
      console.error("[assistant] failed to load history", cause);
      setError(true);
    }
  }, [mode]);

  useEffect(() => {
    const timer = window.setTimeout(() => void load(search), search ? 300 : 0);
    return () => window.clearTimeout(timer);
  }, [load, search]);

  const open = async (id: string) => {
    try {
      await openConversation(id);
      onClose();
    } catch (cause) {
      console.error("[assistant] failed to open conversation", cause);
      setError(true);
    }
  };
  const remove = async (id: string) => {
    try {
      await deleteConversation(id);
      if (id === conversationId) reset();
      await load(search);
    } catch (cause) {
      console.error("[assistant] failed to delete conversation", cause);
      setError(true);
    }
  };

  return (
    <div data-testid="assistant-history" className="absolute inset-0 z-10 flex flex-col bg-[#080b18]">
      <div className="flex items-center gap-2 border-b border-white/[0.07] px-4 py-3">
        <History className="size-4 text-[#9fb4ff]" />
        <p className="flex-1 text-sm font-bold">{tr("المحادثات السابقة", "Previous chats")}</p>
        <button type="button" onClick={onClose} aria-label={tr("إغلاق السجل", "Close history")} className="grid size-9 place-items-center rounded-lg text-slate-400 hover:bg-white/5 hover:text-white">
          <X className="size-4" />
        </button>
      </div>
      <div className="p-3">
        <label className="flex h-10 items-center gap-2 rounded-xl border border-white/10 bg-[#0d1124] px-3 focus-within:border-[#8b6cff]/60">
          <Search className="size-4 text-slate-500" />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            aria-label={tr("ابحث في المحادثات", "Search chats")}
            placeholder={tr("ابحث في المحادثات…", "Search chats…")}
            className="min-w-0 flex-1 bg-transparent text-[13px] outline-hidden placeholder:text-slate-500"
          />
        </label>
      </div>
      <div className="min-h-0 flex-1 space-y-1.5 overflow-y-auto px-3 pb-3 [scrollbar-width:thin]">
        {error ? <p role="alert" className="p-3 text-[12.5px] text-amber-200">{tr("تعذّر تحميل المحادثات.", "Could not load the chats.")}</p> : null}
        {items === null && !error ? <p className="p-3 text-[12.5px] text-slate-500">{tr("جارٍ التحميل…", "Loading…")}</p> : null}
        {items?.length === 0 ? <p className="p-3 text-[12.5px] text-slate-500">{tr("لا توجد محادثات محفوظة.", "No saved chats.")}</p> : null}
        {items?.map((item) => (
          <div key={item.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-1 rounded-xl border border-white/[0.07] bg-white/[0.03] hover:border-[#8b6cff]/40">
            <button type="button" onClick={() => void open(item.id)} className="min-w-0 px-3 py-2.5 text-start">
              <span className="block truncate text-[13px] text-slate-100">{item.title || tr("محادثة", "Chat")}</span>
              <span className="block text-[11px] text-slate-500">
                {new Date(item.lastAt).toLocaleString()} · {item.count} {tr("رسالة", "messages")}
                {item.handedOff ? ` · ${tr("محوّلة للدعم", "sent to support")}` : ""}
              </span>
            </button>
            <button type="button" onClick={() => void remove(item.id)} aria-label={tr("حذف المحادثة", "Delete chat")} title={tr("حذف المحادثة", "Delete chat")} className="me-1.5 grid size-8 place-items-center rounded-lg text-slate-500 hover:bg-red-400/10 hover:text-red-300">
              <Trash2 className="size-3.5" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

const ADMIN_SUGGESTIONS: [string, string][] = [
  ["لخّص الطلبات الجديدة وما ينقصها", "Summarise the new requests and what they are missing"],
  ["ما المشروعات المتأخرة أو التي تحتاج تدخلًا؟", "Which projects are late or need attention?"],
  ["أعطني تقريرًا مختصرًا عن أداء المنصة", "Give me a short report on platform performance"],
  ["اكتب ردًّا احترافيًا لعميل يسأل عن موعد التسليم", "Write a professional reply to a client asking about delivery time"],
];

export function AssistantPanel({ variant, onClose }: { variant: "widget" | "page"; onClose?: () => void }) {
  const { tr, dir } = usePrefs();
  const chat = useAssistant();
  const { setPageOpen } = chat;
  const [draft, setDraft] = useState("");
  const [historyOpen, setHistoryOpen] = useState(false);
  const adminMode = chat.mode === "admin";
  const disabled = chat.config?.enabled === false;
  const headBtn = "grid size-9 shrink-0 place-items-center rounded-lg text-slate-400 transition hover:bg-white/5 hover:text-white";
  const quick: [string, string][] = adminMode
    ? ADMIN_SUGGESTIONS
    : chat.config?.quick.length
      ? chat.config.quick.map((q) => [q.ar, q.en])
      : SUGGESTIONS;
  const endRef = useRef<HTMLDivElement>(null);
  const busy = chat.status !== "online";

  useEffect(() => {
    if (variant !== "page") return;
    setPageOpen(true);
    return () => setPageOpen(false);
  }, [setPageOpen, variant]);

  useEffect(() => {
    endRef.current?.scrollIntoView?.({ block: "end" });
  }, [chat.messages.length, chat.status, chat.failure]);

  const submit = (event?: FormEvent) => {
    event?.preventDefault();
    if (!draft.trim() || busy) return;
    chat.send(draft);
    setDraft("");
  };
  const onKey = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      submit();
    }
  };

  return (
    <section
      dir={dir}
      data-testid="assistant-panel"
      className={`relative flex min-h-0 flex-col overflow-hidden border border-[#8b6cff]/25 bg-[#080b18] text-white ${
        variant === "page" ? "h-[calc(100dvh-11rem)] min-h-[460px] rounded-2xl" : "h-dvh sm:h-full sm:rounded-3xl"
      }`}
    >
      <div className="pointer-events-none absolute -top-24 -end-16 size-56 rounded-full bg-[#7c5cff]/25 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 -start-16 size-56 rounded-full bg-[#38d6ff]/15 blur-3xl" />

      <header className="relative flex items-center gap-3 border-b border-white/[0.07] bg-[#0b0f20]/80 px-4 py-3 backdrop-blur-xl">
        <AssistantOrb active={busy} />
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 truncate text-sm font-extrabold tracking-wide">
            AT Assistant
            {adminMode ? (
              <span className="rounded-full border border-amber-300/40 bg-amber-300/10 px-1.5 py-px text-[9px] font-bold text-amber-200">
                {tr("وضع الإدارة", "Admin mode")}
              </span>
            ) : null}
          </div>
          <div className="flex flex-wrap items-center gap-x-2">
            <StatusLine status={chat.status} />
            {chat.usage?.remaining !== undefined ? (
              <span data-testid="assistant-usage" className="text-[11px] text-[#9fb4ff]">
                {tr(`المتبقي اليوم: ${chat.usage.remaining}`, `Left today: ${chat.usage.remaining}`)}
              </span>
            ) : null}
          </div>
        </div>
        {chat.signedIn && chat.config?.isAdmin ? (
          <button
            type="button"
            onClick={() => chat.setMode(adminMode ? "client" : "admin")}
            aria-pressed={adminMode}
            title={adminMode ? tr("التبديل إلى وضع العميل", "Switch to client mode") : tr("التبديل إلى وضع الإدارة", "Switch to admin mode")}
            aria-label={adminMode ? tr("التبديل إلى وضع العميل", "Switch to client mode") : tr("التبديل إلى وضع الإدارة", "Switch to admin mode")}
            className={`${headBtn} ${adminMode ? "bg-amber-300/10 text-amber-200" : ""}`}
          >
            <ShieldCheck className="size-4" />
          </button>
        ) : null}
        {chat.signedIn && !adminMode && !disabled ? (
          <button
            type="button"
            disabled={busy}
            onClick={() => chat.send(tr("أريد التحدث مع موظف من فريق الدعم.", "I want to talk to a member of the support team."))}
            title={tr("التحدث مع موظف", "Talk to a person")}
            aria-label={tr("التحدث مع موظف", "Talk to a person")}
            className={`${headBtn} disabled:opacity-40`}
          >
            <Headset className="size-4" />
          </button>
        ) : null}
        {chat.signedIn ? (
          <button
            type="button"
            onClick={() => setHistoryOpen(true)}
            title={tr("المحادثات السابقة", "Previous chats")}
            aria-label={tr("المحادثات السابقة", "Previous chats")}
            className={headBtn}
          >
            <History className="size-4" />
          </button>
        ) : null}
        {chat.messages.length ? (
          <button
            type="button"
            onClick={chat.reset}
            title={tr("محادثة جديدة", "New chat")}
            aria-label={tr("محادثة جديدة", "New chat")}
            className="grid size-9 place-items-center rounded-lg text-slate-400 transition hover:bg-white/5 hover:text-white"
          >
            <SquarePen className="size-4" />
          </button>
        ) : null}
        {variant === "widget" ? (
          <>
            {chat.signedIn ? (
              <Link
                to="/account"
                onClick={onClose}
                title={tr("فتح حسابي", "Open my account")}
                aria-label={tr("فتح حسابي", "Open my account")}
                className="hidden size-9 place-items-center rounded-lg text-slate-400 transition hover:bg-white/5 hover:text-white sm:grid"
              >
                <Maximize2 className="size-4" />
              </Link>
            ) : null}
            <button
              type="button"
              onClick={onClose}
              aria-label={tr("إغلاق", "Close")}
              className="grid size-9 place-items-center rounded-lg text-slate-400 transition hover:bg-white/5 hover:text-white"
            >
              <X className="size-4" />
            </button>
          </>
        ) : null}
      </header>

      <div className="relative min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain px-4 py-5 [scrollbar-width:thin]">
        {!chat.signedIn ? (
          <div className="grid h-full place-items-center text-center">
            <div className="max-w-xs">
              <AssistantOrb className="mx-auto size-16" />
              <p className="mt-4 text-base font-extrabold">{tr("مرحبًا، أنا AT Assistant", "Hi, I'm AT Assistant")}</p>
              <p className="mt-2 text-[13px] leading-6 text-slate-400">
                {tr(
                  "سجّل الدخول إلى حسابك لتبدأ المحادثة وتتابع طلباتك ومشروعاتك.",
                  "Sign in to your account to start chatting and follow your requests and projects.",
                )}
              </p>
              <Link
                to="/login"
                onClick={onClose}
                className="mt-5 inline-flex items-center gap-2 rounded-xl bg-linear-to-r from-[#7c5cff] to-[#38bdf8] px-5 py-2.5 text-sm font-bold text-white shadow-[0_10px_30px_-12px_rgba(124,92,255,.9)]"
              >
                <LogIn className="size-4" />
                {tr("تسجيل الدخول", "Sign in")}
              </Link>
            </div>
          </div>
        ) : chat.messages.length === 0 ? (
          <div className="mx-auto max-w-md pt-4 text-center">
            <AssistantOrb className="mx-auto size-16" />
            <p className="mt-4 text-base font-extrabold">{tr("مرحبًا بك في AT Assistant", "Welcome to AT Assistant")}</p>
            <p className="mt-2 text-[13px] leading-6 text-slate-400">
              {disabled
                ? tr(chat.config?.disabled.ar ?? "", chat.config?.disabled.en ?? "")
                : adminMode
                  ? tr("ألخّص لك الطلبات والمشروعات والعملاء، وأساعدك في كتابة الردود والتقارير.", "I summarise requests, projects and clients, and help you write replies and reports.")
                  : (chat.config && tr(chat.config.welcome.ar, chat.config.welcome.en)) ||
                    tr(
                      "أساعدك في معرفة خدماتنا، تجهيز طلب موقعك، متابعة مشروعاتك، والدعم الفني.",
                      "I can explain our services, prepare your website request, follow your projects and help with support.",
                    )}
            </p>
            <div className={`mt-5 grid gap-2 sm:grid-cols-2 ${disabled ? "hidden" : ""}`}>
              {quick.map(([ar, en]) => (
                <button
                  key={en}
                  type="button"
                  onClick={() => chat.send(tr(ar, en))}
                  className="rounded-xl border border-white/[0.08] bg-white/[0.03] px-3 py-2.5 text-start text-[12.5px] text-slate-200 transition hover:border-[#8b6cff]/50 hover:bg-[#7b61ff]/10"
                >
                  {tr(ar, en)}
                </button>
              ))}
            </div>
          </div>
        ) : (
          chat.messages.map((message) =>
            message.role === "user" ? (
              <UserMessage key={message.id} message={message} initial={chat.userInitial} />
            ) : (
              <AiMessage
                key={message.id}
                message={message}
                typing={chat.typingId === message.id}
                onDone={chat.finishTyping}
              />
            ),
          )
        )}
        {chat.status === "thinking" ? <ThinkingBubble /> : null}
        {chat.failure ? <FailureNotice kind={chat.failure} onRetry={chat.retry} /> : null}
        <div ref={endRef} />
      </div>
      {historyOpen ? <HistoryPanel onClose={() => setHistoryOpen(false)} /> : null}

      {chat.signedIn && !disabled ? (
        <form onSubmit={submit} className="relative border-t border-white/[0.07] bg-[#0b0f20]/80 p-3 backdrop-blur-xl">
          <div className="flex items-end gap-2 rounded-2xl border border-white/10 bg-[#0d1124] p-1.5 transition focus-within:border-[#8b6cff]/60 focus-within:shadow-[0_0_0_3px_rgba(124,92,255,.15)]">
            <textarea
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              onKeyDown={onKey}
              rows={1}
              maxLength={2000}
              aria-label={tr("اكتب رسالتك", "Write your message")}
              placeholder={tr("اكتب رسالتك…", "Write your message…")}
              className="max-h-32 min-h-10 flex-1 resize-none bg-transparent px-3 py-2 text-[13.5px] leading-6 text-white outline-hidden placeholder:text-slate-500"
            />
            <button
              type="submit"
              disabled={busy || !draft.trim()}
              aria-label={tr("إرسال", "Send")}
              className="grid size-10 shrink-0 place-items-center rounded-xl bg-linear-to-br from-[#7c5cff] to-[#38bdf8] text-white transition disabled:opacity-40"
            >
              <Send className="size-4 rtl:-scale-x-100" />
            </button>
          </div>
          <p className="mt-1.5 text-center text-[10.5px] text-slate-500">
            {tr(
              "ردود المساعد مولّدة بالذكاء الاصطناعي وقد تحتاج مراجعة من فريقنا.",
              "Replies are AI-generated and may need review by our team.",
            )}
          </p>
        </form>
      ) : null}
    </section>
  );
}

const LAUNCHER_KEY = "atp1-assistant-launcher";
const LAUNCHER_SIZE = 56;
type Point = { x: number; y: number };

/** Keeps the launcher fully inside the window. */
export function clampToViewport(point: Point, width: number, height: number, size = LAUNCHER_SIZE, margin = 8): Point {
  return {
    x: Math.min(Math.max(margin, point.x), Math.max(margin, width - size - margin)),
    y: Math.min(Math.max(margin, point.y), Math.max(margin, height - size - margin)),
  };
}

/** The floating launcher shown on every page. It can be dragged anywhere and stays where it was left. */
export function AssistantWidget() {
  const { tr } = usePrefs();
  const { pageOpen } = useAssistant();
  const [open, setOpen] = useState(false);
  const [position, setPosition] = useState<Point | null>(null);
  const drag = useRef<{ startX: number; startY: number; originX: number; originY: number; moved: boolean } | null>(null);
  const suppressClick = useRef(false);

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(LAUNCHER_KEY) ?? "null") as Partial<Point> | null;
      if (typeof saved?.x === "number" && typeof saved.y === "number") {
        setPosition(clampToViewport({ x: saved.x, y: saved.y }, window.innerWidth, window.innerHeight));
      }
    } catch {
      // no saved position
    }
    const onResize = () => setPosition((current) => (current ? clampToViewport(current, window.innerWidth, window.innerHeight) : current));
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  if (pageOpen) return null;
  return (
    <>
      {open ? (
        <div className="fixed inset-0 z-[60] animate-in duration-200 fade-in slide-in-from-bottom-4 sm:inset-auto sm:end-5 sm:bottom-24 sm:h-[min(640px,calc(100dvh-8rem))] sm:w-[400px] sm:shadow-[0_30px_80px_-20px_rgba(124,92,255,.55)]">
          <AssistantPanel variant="widget" onClose={() => setOpen(false)} />
        </div>
      ) : null}
      <button
        type="button"
        data-testid="assistant-launcher"
        onPointerDown={(event) => {
          const box = event.currentTarget.getBoundingClientRect();
          drag.current = { startX: event.clientX, startY: event.clientY, originX: box.left, originY: box.top, moved: false };
          event.currentTarget.setPointerCapture?.(event.pointerId);
        }}
        onPointerMove={(event) => {
          const state = drag.current;
          if (!state) return;
          const dx = event.clientX - state.startX;
          const dy = event.clientY - state.startY;
          if (!state.moved && Math.hypot(dx, dy) < 6) return;
          state.moved = true;
          setPosition(clampToViewport({ x: state.originX + dx, y: state.originY + dy }, window.innerWidth, window.innerHeight));
        }}
        onPointerUp={(event) => {
          const state = drag.current;
          drag.current = null;
          event.currentTarget.releasePointerCapture?.(event.pointerId);
          if (!state?.moved) return;
          suppressClick.current = true;
          const box = event.currentTarget.getBoundingClientRect();
          try {
            localStorage.setItem(LAUNCHER_KEY, JSON.stringify({ x: box.left, y: box.top }));
          } catch {
            // storage unavailable
          }
        }}
        onPointerCancel={() => {
          drag.current = null;
        }}
        onClick={() => {
          if (suppressClick.current) {
            suppressClick.current = false;
            return;
          }
          setOpen((value) => !value);
        }}
        style={position ? { left: position.x, top: position.y, right: "auto", bottom: "auto" } : undefined}
        title={tr("اسحب الأيقونة لتحريكها", "Drag the icon to move it")}
        aria-label={tr("فتح المساعد الذكي", "Open the AI assistant")}
        className={`fixed end-4 bottom-4 z-[55] cursor-grab touch-none rounded-full transition-transform select-none hover:scale-105 active:cursor-grabbing sm:end-5 sm:bottom-5 ${open ? "max-sm:hidden" : ""}`}
      >
        <AssistantOrb className="size-14" />
      </button>
    </>
  );
}
