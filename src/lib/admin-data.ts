import type {
  ClientDelivery,
  ClientMessage,
  ClientProfile,
} from "./portal-data";
import { supabase } from "./supabase";

export type AdminRequest = {
  id: string;
  request_number: string;
  client_id: string;
  title: string;
  site_type: string;
  description: string | null;
  budget_min: number | null;
  budget_max: number | null;
  currency: string | null;
  quoted_price: number | null;
  quoted_days: number | null;
  admin_notes: string | null;
  rejection_reason: string | null;
  status: string | null;
  created_at: string | null;
  specs?: unknown;
  design_prefs?: unknown;
};

export type AdminProject = {
  id: string;
  project_number: string;
  request_id: string | null;
  client_id: string;
  title: string;
  status: string | null;
  progress: number | null;
  due_date: string | null;
  preview_url: string | null;
  final_url: string | null;
  created_at: string | null;
};

export type AdminPayment = {
  id: string;
  project_id: string;
  client_id: string;
  amount: number;
  currency: string | null;
  method: string;
  status: string | null;
  created_at: string | null;
};

export type AdminRevision = {
  id: string;
  project_id: string;
  client_id: string;
  description: string;
  status: string | null;
  admin_response: string | null;
  created_at: string | null;
};

export type AdminReview = {
  id: string;
  project_id: string;
  client_id: string;
  rating: number;
  comment: string | null;
  is_approved: boolean | null;
  created_at: string | null;
};

export type ContactMessage = {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  subject: string | null;
  message: string;
  created_at: string | null;
};

export type AdminData = {
  clients: ClientProfile[];
  requests: AdminRequest[];
  projects: AdminProject[];
  payments: AdminPayment[];
  messages: ClientMessage[];
  revisions: AdminRevision[];
  reviews: AdminReview[];
  contacts: ContactMessage[];
  deliveries: ClientDelivery[];
};

export type Thread = {
  key: string;
  kind: "project" | "request";
  id: string;
  title: string;
  clientId: string;
  clientName: string;
  messages: ClientMessage[];
  unread: number;
  lastAt: string;
};

function db() {
  if (!supabase) throw new Error("Supabase is not configured.");
  return supabase;
}

function check(error: { message: string } | null) {
  if (error) throw new Error(error.message);
}

/** True only when the database says this account is an admin; the database enforces it again on every read and write. */
export async function isAdminAccount(userId: string): Promise<boolean> {
  const { data, error } = await db().from("user_roles").select("role").eq("user_id", userId).maybeSingle();
  check(error);
  return (data as { role?: string } | null)?.role === "admin";
}

export async function loadAdminData(): Promise<AdminData> {
  const client = db();
  const latest = { ascending: false } as const;
  const [clients, requests, projects, payments, messages, revisions, reviews, contacts, deliveries] =
    await Promise.all([
      client.from("profiles").select("id,full_name,phone,avatar_url,account_status,created_at").order("created_at", latest).limit(500),
      client
        .from("requests")
        .select("id,request_number,client_id,title,site_type,description,budget_min,budget_max,currency,quoted_price,quoted_days,admin_notes,rejection_reason,status,created_at,specs,design_prefs")
        .order("created_at", latest)
        .limit(500),
      client
        .from("projects")
        .select("id,project_number,request_id,client_id,title,status,progress,due_date,preview_url,final_url,created_at")
        .order("created_at", latest)
        .limit(500),
      client.from("payments").select("id,project_id,client_id,amount,currency,method,status,created_at").order("created_at", latest).limit(500),
      client.from("messages").select("id,request_id,project_id,sender_id,body,is_read,created_at").order("created_at", latest).limit(1000),
      client.from("revisions").select("id,project_id,client_id,description,status,admin_response,created_at").order("created_at", latest).limit(500),
      client.from("reviews").select("id,project_id,client_id,rating,comment,is_approved,created_at").order("created_at", latest).limit(500),
      client.from("contact_messages").select("id,name,email,phone,subject,message,created_at").order("created_at", latest).limit(500),
      client.from("deliveries").select("id,project_id,version_type,preview_url,notes,client_approved,created_at").order("created_at", latest).limit(500),
    ]);
  for (const result of [clients, requests, projects, payments, messages, revisions, reviews, contacts, deliveries]) {
    check(result.error);
  }
  return {
    clients: (clients.data ?? []) as ClientProfile[],
    requests: (requests.data ?? []) as AdminRequest[],
    projects: (projects.data ?? []) as AdminProject[],
    payments: (payments.data ?? []) as AdminPayment[],
    messages: (messages.data ?? []) as ClientMessage[],
    revisions: (revisions.data ?? []) as AdminRevision[],
    reviews: (reviews.data ?? []) as AdminReview[],
    contacts: (contacts.data ?? []) as ContactMessage[],
    deliveries: (deliveries.data ?? []) as ClientDelivery[],
  };
}

/** Groups messages into one conversation per project or request, newest conversation first. */
export function buildThreads(
  data: Pick<AdminData, "messages" | "projects" | "requests" | "clients">,
): Thread[] {
  const names = new Map(data.clients.map((c) => [c.id, c.full_name]));
  const threads = new Map<string, Thread>();
  for (const message of data.messages) {
    const project = message.project_id ? data.projects.find((p) => p.id === message.project_id) : undefined;
    const request = !project && message.request_id ? data.requests.find((r) => r.id === message.request_id) : undefined;
    const owner = project ?? request;
    if (!owner) continue;
    const kind = project ? "project" : "request";
    const key = `${kind}:${owner.id}`;
    let thread = threads.get(key);
    if (!thread) {
      thread = {
        key,
        kind,
        id: owner.id,
        title: owner.title,
        clientId: owner.client_id,
        clientName: names.get(owner.client_id) ?? "",
        messages: [],
        unread: 0,
        lastAt: "",
      };
      threads.set(key, thread);
    }
    thread.messages.push(message);
    if (message.sender_id === owner.client_id && message.is_read !== true) thread.unread += 1;
    if ((message.created_at ?? "") > thread.lastAt) thread.lastAt = message.created_at ?? "";
  }
  const list = [...threads.values()];
  for (const thread of list) {
    thread.messages.sort((a, b) => (a.created_at ?? "").localeCompare(b.created_at ?? ""));
  }
  return list.sort((a, b) => b.lastAt.localeCompare(a.lastAt));
}

// A notification is a courtesy to the client; failing to write one never fails the action itself.
async function notify(userId: string, title: string, body: string) {
  const { error } = await db().from("notifications").insert({ user_id: userId, title, body });
  if (error) console.error("[admin] notification failed:", error.message);
}

export async function updateRequest(
  request: AdminRequest,
  fields: Pick<AdminRequest, "status" | "quoted_price" | "quoted_days" | "admin_notes" | "rejection_reason">,
) {
  const { error } = await db()
    .from("requests")
    .update({ ...fields, updated_at: new Date().toISOString() })
    .eq("id", request.id);
  check(error);
  if (fields.status !== request.status || fields.quoted_price !== request.quoted_price) {
    await notify(request.client_id, "تحديث على طلبك", `تم تحديث طلبك «${request.title}». افتح «طلباتي» لمعرفة التفاصيل.`);
  }
}

export async function convertRequestToProject(request: AdminRequest) {
  const client = db();
  const { error } = await client.from("projects").insert({
    project_number: `PRJ-${crypto.randomUUID().replaceAll("-", "").slice(0, 10).toUpperCase()}`,
    request_id: request.id,
    client_id: request.client_id,
    title: request.title,
  });
  check(error);
  const { error: statusError } = await client
    .from("requests")
    .update({ status: "converted", updated_at: new Date().toISOString() })
    .eq("id", request.id);
  check(statusError);
  await notify(request.client_id, "بدأ مشروعك", `تم تحويل طلبك «${request.title}» إلى مشروع. تابعه من «مشروعاتي».`);
}

export async function updateProject(
  project: AdminProject,
  fields: Pick<AdminProject, "status" | "progress" | "due_date" | "preview_url" | "final_url">,
) {
  const { error } = await db().from("projects").update(fields).eq("id", project.id);
  check(error);
  if (fields.status !== project.status) {
    await notify(project.client_id, "تحديث على مشروعك", `تم تحديث حالة مشروعك «${project.title}».`);
  }
}

export async function addDelivery(
  project: AdminProject,
  delivery: { version_type: "draft" | "final"; preview_url: string | null; notes: string | null },
) {
  const { error } = await db().from("deliveries").insert({ project_id: project.id, ...delivery });
  check(error);
  await notify(project.client_id, "تسليم جديد", `تم رفع تسليم جديد لمشروعك «${project.title}». راجعه من «ملفاتي وتسليماتي».`);
}

export async function markThreadRead(thread: Thread) {
  const ids = thread.messages
    .filter((m) => m.sender_id === thread.clientId && m.is_read !== true)
    .map((m) => m.id);
  if (!ids.length) return;
  const { error } = await db().from("messages").update({ is_read: true }).in("id", ids);
  check(error);
}

export async function replyToThread(adminId: string, thread: Thread, body: string) {
  const { error } = await db()
    .from("messages")
    .insert({
      sender_id: adminId,
      body,
      ...(thread.kind === "project" ? { project_id: thread.id } : { request_id: thread.id }),
    });
  check(error);
  await markThreadRead(thread);
  await notify(thread.clientId, "رد جديد من فريق AT_PLUS_1", `لديك رد جديد بخصوص «${thread.title}». افتح «المحادثات» لقراءته.`);
}

export async function respondToRevision(revision: AdminRevision, status: string, adminResponse: string | null) {
  const { error } = await db()
    .from("revisions")
    .update({ status, admin_response: adminResponse })
    .eq("id", revision.id);
  check(error);
  await notify(revision.client_id, "رد على طلب التعديل", "تم تحديث طلب التعديل الخاص بك. افتح «الدعم الفني» لمعرفة التفاصيل.");
}

export async function addPayment(
  project: AdminProject,
  payment: { amount: number; method: string; status: string },
) {
  const { error } = await db()
    .from("payments")
    .insert({ project_id: project.id, client_id: project.client_id, ...payment });
  check(error);
  await notify(project.client_id, "دفعة جديدة", `تم تسجيل دفعة على مشروعك «${project.title}». راجعها من «الفواتير والمدفوعات».`);
}

export async function updatePaymentStatus(paymentId: string, status: string) {
  const { error } = await db().from("payments").update({ status }).eq("id", paymentId);
  check(error);
}

export async function setReviewApproved(reviewId: string, approved: boolean) {
  const { error } = await db().from("reviews").update({ is_approved: approved }).eq("id", reviewId);
  check(error);
}

export type ContentTable = "services" | "packages" | "portfolio_items" | "faqs";
export type ContentRow = Record<string, unknown> & { id: string };

export async function loadContentRows(table: ContentTable): Promise<ContentRow[]> {
  const { data, error } = await db().from(table).select("*");
  check(error);
  return (data ?? []) as ContentRow[];
}

export async function saveContentRow(table: ContentTable, id: string | null, values: Record<string, unknown>) {
  const query = id ? db().from(table).update(values).eq("id", id) : db().from(table).insert(values);
  const { error } = await query;
  check(error);
}

export async function deleteContentRow(table: ContentTable, id: string) {
  const { error } = await db().from(table).delete().eq("id", id);
  check(error);
}

export function subscribeToAdminData(onChange: () => void) {
  const client = db();
  let channel = client.channel("admin-dashboard");
  for (const table of ["profiles", "requests", "projects", "payments", "messages", "revisions", "reviews", "deliveries"]) {
    channel = channel.on("postgres_changes", { event: "*", schema: "public", table }, onChange);
  }
  channel.subscribe((status) => {
    if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
      console.warn("[admin] live updates unavailable:", status);
    }
  });
  return () => {
    void client.removeChannel(channel);
  };
}
