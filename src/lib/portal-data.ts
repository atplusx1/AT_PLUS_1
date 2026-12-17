import { supabase } from "./supabase";

export type ClientProfile = {
  id: string;
  full_name: string;
  phone: string | null;
  avatar_url: string | null;
  account_status: string | null;
  created_at: string | null;
};

export type ClientRequest = {
  id: string;
  request_number: string;
  title: string;
  site_type: string;
  status: string;
  created_at: string | null;
  updated_at: string | null;
};

export type ClientProject = {
  id: string;
  project_number: string;
  title: string;
  status: string;
  progress: number | null;
  due_date: string | null;
};

export type ClientPayment = {
  id: string;
  amount: number;
  currency: string | null;
  status: string | null;
  created_at: string | null;
};

export type ClientNotification = {
  id: string;
  title: string;
  body: string | null;
  link: string | null;
  is_read: boolean | null;
  created_at: string | null;
};

export type ClientDelivery = {
  id: string;
  project_id: string;
  version_type: string;
  preview_url: string | null;
  notes: string | null;
  client_approved: boolean | null;
  created_at: string | null;
};

export type ClientMessage = {
  id: string;
  request_id: string | null;
  project_id: string | null;
  sender_id: string;
  body: string;
  is_read: boolean | null;
  created_at: string | null;
};

export type ClientRevision = {
  id: string;
  project_id: string;
  description: string;
  status: string | null;
  admin_response: string | null;
  created_at: string | null;
};

export type ClientReview = {
  id: string;
  project_id: string;
  rating: number;
  comment: string | null;
  is_approved: boolean | null;
  created_at: string | null;
};

export type ClientDashboardData = {
  profile: ClientProfile | null;
  requests: ClientRequest[];
  projects: ClientProject[];
  payments: ClientPayment[];
  notifications: ClientNotification[];
  deliveries: ClientDelivery[];
  messages: ClientMessage[];
  revisions: ClientRevision[];
  reviews: ClientReview[];
  warnings: string[];
};

export type AdminDashboardData = {
  role: string;
  counts: {
    clients: number;
    requests: number;
    projects: number;
    payments: number;
  };
  clients: ClientProfile[];
  requests: ClientRequest[];
  projects: ClientProject[];
  payments: ClientPayment[];
};

function requireSupabase() {
  if (!supabase) throw new Error("Supabase is not configured.");
  return supabase;
}

function throwIfError(error: { message: string } | null) {
  if (error) throw new Error(error.message);
}

export async function loadClientDashboard(userId: string): Promise<ClientDashboardData> {
  const client = requireSupabase();
  const warnings: string[] = [];
  const recordError = (table: string, error: { message: string } | null) => {
    if (!error) return;
    console.error(`[client portal] ${table}: ${error.message}`);
    warnings.push(`${table}: ${error.message}`);
  };
  const [profile, requests, projects, payments, notifications, reviews] = await Promise.all([
    client
      .from("profiles")
      .select("id,full_name,phone,avatar_url,account_status,created_at")
      .eq("id", userId)
      .maybeSingle(),
    client
      .from("requests")
      .select("id,request_number,title,site_type,status,created_at,updated_at")
      .eq("client_id", userId)
      .order("created_at", { ascending: false }),
    client
      .from("projects")
      .select("id,project_number,title,status,progress,due_date")
      .eq("client_id", userId)
      .order("created_at", { ascending: false }),
    client
      .from("payments")
      .select("id,amount,currency,status,created_at")
      .eq("client_id", userId)
      .order("created_at", { ascending: false }),
    client
      .from("notifications")
      .select("id,title,body,link,is_read,created_at")
      .eq("user_id", userId)
      .order("created_at", { ascending: false }),
    client
      .from("reviews")
      .select("id,project_id,rating,comment,is_approved,created_at")
      .eq("client_id", userId)
      .order("created_at", { ascending: false }),
  ]);
  recordError("profiles", profile.error);
  recordError("requests", requests.error);
  recordError("projects", projects.error);
  recordError("payments", payments.error);
  recordError("notifications", notifications.error);
  recordError("reviews", reviews.error);

  const requestRows = (requests.error ? [] : (requests.data ?? [])) as ClientRequest[];
  const projectRows = (projects.error ? [] : (projects.data ?? [])) as ClientProject[];
  const requestIds = requestRows.map((request) => request.id);
  const projectIds = projectRows.map((project) => project.id);
  const [deliveries, revisions, requestMessages, projectMessages] = await Promise.all([
    projectIds.length
      ? client
          .from("deliveries")
          .select("id,project_id,version_type,preview_url,notes,client_approved,created_at")
          .in("project_id", projectIds)
          .order("created_at", { ascending: false })
      : Promise.resolve({ data: [], error: null }),
    projectIds.length
      ? client
          .from("revisions")
          .select("id,project_id,description,status,admin_response,created_at")
          .in("project_id", projectIds)
          .order("created_at", { ascending: false })
      : Promise.resolve({ data: [], error: null }),
    requestIds.length
      ? client
          .from("messages")
          .select("id,request_id,project_id,sender_id,body,is_read,created_at")
          .in("request_id", requestIds)
          .order("created_at", { ascending: false })
      : Promise.resolve({ data: [], error: null }),
    projectIds.length
      ? client
          .from("messages")
          .select("id,request_id,project_id,sender_id,body,is_read,created_at")
          .in("project_id", projectIds)
          .order("created_at", { ascending: false })
      : Promise.resolve({ data: [], error: null }),
  ]);
  recordError("deliveries", deliveries.error);
  recordError("revisions", revisions.error);
  recordError("messages(requests)", requestMessages.error);
  recordError("messages(projects)", projectMessages.error);
  const messageMap = new Map<string, ClientMessage>();
  for (const message of [
    ...(requestMessages.error ? [] : (requestMessages.data ?? [])),
    ...(projectMessages.error ? [] : (projectMessages.data ?? [])),
  ] as ClientMessage[]) {
    messageMap.set(message.id, message);
  }

  return {
    profile: (profile.error ? null : profile.data) as ClientProfile | null,
    requests: requestRows,
    projects: projectRows,
    payments: (payments.error ? [] : (payments.data ?? [])) as ClientPayment[],
    notifications: (notifications.error ? [] : (notifications.data ?? [])) as ClientNotification[],
    deliveries: (deliveries.error ? [] : (deliveries.data ?? [])) as ClientDelivery[],
    messages: [...messageMap.values()].sort((a, b) =>
      (b.created_at ?? "").localeCompare(a.created_at ?? ""),
    ),
    revisions: (revisions.error ? [] : (revisions.data ?? [])) as ClientRevision[],
    reviews: (reviews.error ? [] : (reviews.data ?? [])) as ClientReview[],
    warnings,
  };
}

export async function loadAdminDashboard(userId: string): Promise<AdminDashboardData | null> {
  const client = requireSupabase();
  const { data: roleRows, error: roleError } = await client
    .from("user_roles")
    .select("role")
    .eq("user_id", userId)
    .limit(20);
  throwIfError(roleError);

  const roles = (roleRows ?? []) as { role?: string }[];
  const role = roles.find((item) => {
    const normalized = item.role?.toLowerCase().replace(/[\s-]+/g, "_");
    return normalized === "admin" || normalized === "super_admin";
  })?.role;
  if (!role) return null;

  const [
    clientCount,
    requestCount,
    projectCount,
    paymentCount,
    clients,
    requests,
    projects,
    payments,
  ] = await Promise.all([
    client.from("profiles").select("id", { count: "exact", head: true }),
    client.from("requests").select("id", { count: "exact", head: true }),
    client.from("projects").select("id", { count: "exact", head: true }),
    client.from("payments").select("id", { count: "exact", head: true }),
    client
      .from("profiles")
      .select("id,full_name,phone,avatar_url,account_status,created_at")
      .order("created_at", { ascending: false })
      .limit(10),
    client
      .from("requests")
      .select("id,request_number,title,site_type,status,created_at,updated_at")
      .order("created_at", { ascending: false })
      .limit(10),
    client
      .from("projects")
      .select("id,project_number,title,status,progress,due_date")
      .order("created_at", { ascending: false })
      .limit(10),
    client
      .from("payments")
      .select("id,amount,currency,status,created_at")
      .order("created_at", { ascending: false })
      .limit(10),
  ]);
  throwIfError(clientCount.error);
  throwIfError(requestCount.error);
  throwIfError(projectCount.error);
  throwIfError(paymentCount.error);
  throwIfError(clients.error);
  throwIfError(requests.error);
  throwIfError(projects.error);
  throwIfError(payments.error);

  return {
    role,
    counts: {
      clients: clientCount.count ?? 0,
      requests: requestCount.count ?? 0,
      projects: projectCount.count ?? 0,
      payments: paymentCount.count ?? 0,
    },
    clients: (clients.data ?? []) as ClientProfile[],
    requests: (requests.data ?? []) as ClientRequest[],
    projects: (projects.data ?? []) as ClientProject[],
    payments: (payments.data ?? []) as ClientPayment[],
  };
}

export function subscribeToClientDashboard(
  userId: string,
  requestIds: string[],
  projectIds: string[],
  onChange: () => void,
  onStatus: (status: string) => void,
) {
  const client = requireSupabase();
  const channel = client
    .channel(`client-portal:${userId}`)
    .on(
      "postgres_changes",
      { event: "*", schema: "public", table: "profiles", filter: `id=eq.${userId}` },
      onChange,
    )
    .on(
      "postgres_changes",
      { event: "*", schema: "public", table: "requests", filter: `client_id=eq.${userId}` },
      onChange,
    )
    .on(
      "postgres_changes",
      { event: "*", schema: "public", table: "projects", filter: `client_id=eq.${userId}` },
      onChange,
    )
    .on(
      "postgres_changes",
      { event: "*", schema: "public", table: "payments", filter: `client_id=eq.${userId}` },
      onChange,
    )
    .on(
      "postgres_changes",
      { event: "*", schema: "public", table: "notifications", filter: `user_id=eq.${userId}` },
      onChange,
    )
    .on(
      "postgres_changes",
      { event: "*", schema: "public", table: "reviews", filter: `client_id=eq.${userId}` },
      onChange,
    )
    .subscribe((status) => onStatus(status));
  let relatedChannel = client.channel(`client-related:${userId}`);
  for (const id of requestIds) {
    relatedChannel = relatedChannel.on(
      "postgres_changes",
      { event: "*", schema: "public", table: "messages", filter: `request_id=eq.${id}` },
      onChange,
    );
  }
  for (const id of projectIds) {
    for (const table of ["messages", "deliveries", "revisions"] as const) {
      relatedChannel = relatedChannel.on(
        "postgres_changes",
        { event: "*", schema: "public", table, filter: `project_id=eq.${id}` },
        onChange,
      );
    }
  }
  const hasRelatedRows = requestIds.length > 0 || projectIds.length > 0;
  if (hasRelatedRows) relatedChannel.subscribe((status) => onStatus(status));
  return () => {
    void client.removeChannel(channel);
    if (hasRelatedRows) void client.removeChannel(relatedChannel);
  };
}

export function subscribeToAdminDashboard(
  onChange: () => void,
  onStatus: (status: string) => void,
) {
  const client = requireSupabase();
  const channel = client
    .channel("admin-dashboard")
    .on("postgres_changes", { event: "*", schema: "public", table: "profiles" }, onChange)
    .on("postgres_changes", { event: "*", schema: "public", table: "requests" }, onChange)
    .on("postgres_changes", { event: "*", schema: "public", table: "projects" }, onChange)
    .on("postgres_changes", { event: "*", schema: "public", table: "payments" }, onChange)
    .subscribe((status) => onStatus(status));
  return () => {
    void client.removeChannel(channel);
  };
}
