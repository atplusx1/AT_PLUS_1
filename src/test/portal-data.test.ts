import { describe, expect, it } from "vitest";
import { buildClientThreads, clientNumber, messageRole, type ClientMessage } from "@/lib/portal-data";

const msg = (id: string, at: string, target: { project_id?: string; request_id?: string }, sender = "client-1"): ClientMessage => ({
  id,
  request_id: target.request_id ?? null,
  project_id: target.project_id ?? null,
  sender_id: sender,
  body: id,
  is_read: false,
  created_at: at,
});

describe("client conversations", () => {
  const projects = [{ id: "p1", project_number: "PRJ-1", title: "Store", status: "in_progress", progress: 10, due_date: null }];
  const requests = [
    { id: "r1", request_number: "REQ-1", title: "Landing", site_type: "website", status: "new", created_at: null, updated_at: null },
    { id: "r2", request_number: "REQ-2", title: "Quiet", site_type: "website", status: "new", created_at: null, updated_at: null },
  ];

  it("groups messages per project or request, oldest first, newest conversation on top", () => {
    const threads = buildClientThreads({
      projects,
      requests,
      messages: [
        msg("b", "2026-12-02T10:00:00Z", { project_id: "p1" }, "admin-1"),
        msg("a", "2026-12-01T10:00:00Z", { project_id: "p1" }),
        msg("c", "2026-12-03T10:00:00Z", { request_id: "r1" }),
      ],
    });
    expect(threads.map((t) => t.key)).toEqual(["request:r1", "project:p1", "request:r2"]);
    expect(threads[1]?.messages.map((m) => m.id)).toEqual(["a", "b"]);
    expect(threads[2]?.messages).toEqual([]);
  });

  it("marks the client's own messages as client and every other sender as admin", () => {
    expect(messageRole("client-1", "client-1")).toBe("client");
    expect(messageRole("admin-1", "client-1")).toBe("admin");
  });

  it("derives a stable client number from the account id", () => {
    expect(clientNumber("3f2a9c1e-77aa-4b0c-9d11-000000000000")).toBe("AT-3F2A9C1E");
  });
});
