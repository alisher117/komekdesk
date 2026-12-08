import { describe, test, expect, vi } from "vitest";

const query = vi.hoisted(() => vi.fn());

vi.mock("server-only", () => ({}));
vi.mock("../core", () => ({ getPool: () => ({ query }) }));

import { createInvite } from "./invites";

describe("createInvite", () => {
  test("existing user -> user_exists, and no invite is inserted", async () => {
    query.mockResolvedValue({ rows: [{}] });
    const result = await createInvite({ email: "a@example.com", role: "operator", invitedBy: "admin-1" });
    expect(result).toEqual({ error: "user_exists" });
    // Only the user lookup ran: no delete, no insert.
    expect(query).toHaveBeenCalledTimes(1);
    expect(query.mock.calls[0][0]).toContain("from users");
  });
});
