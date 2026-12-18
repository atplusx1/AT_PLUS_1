import { describe, expect, it } from "vitest";
import { withLocalExpiry } from "@/lib/session-clock";

describe("withLocalExpiry", () => {
  it("keeps a one-hour session valid for an hour on a device whose clock is an hour ahead", () => {
    const serverNow = 1_800_000_000;
    const deviceNow = serverNow + 3600;
    const body = { access_token: "t", expires_in: 3600, expires_at: serverNow + 3600 };
    expect(withLocalExpiry(body, deviceNow).expires_at - deviceNow).toBe(3600);
  });

  it("restamps a session nested under `session`", () => {
    const body = { user: {}, session: { access_token: "t", expires_in: 3600, expires_at: 1 } };
    expect(withLocalExpiry(body, 1000).session.expires_at).toBe(4600);
  });

  it("leaves responses without a session untouched", () => {
    expect(withLocalExpiry({ user: { id: "u" } }, 1000)).toEqual({ user: { id: "u" } });
  });
});
