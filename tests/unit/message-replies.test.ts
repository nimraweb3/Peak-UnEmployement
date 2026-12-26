import { expect, it, vi } from "vitest";
import { Hono } from "hono";
import chat from "../../src/worker/routes/chat";
import type { Env } from "../../src/worker/lib";

it.each(["rooms", "conversations"])(
  "loads visible replies in a single scoped query for %s",
  async (kind) => {
    const id = crypto.randomUUID();
    const rows = [
      { reply_to_message_id: "a" },
      { reply_to_message_id: "a" },
      { reply_to_message_id: "hidden" },
    ];
    const original = { id: "a", content: "visible" };
    const query = {
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      order: vi.fn().mockReturnThis(),
      limit: () => ({ data: rows }),
      in: vi.fn().mockResolvedValue({ data: [original] }),
    };
    const db = { from: () => query, rpc: () => ({ data: true }) };
    const app = new Hono<Env>();
    app.use("*", async (c, next) => {
      c.set("db", db as unknown as Env["Variables"]["db"]);
      await next();
    });
    app.route("/", chat);
    const res = await app.request("/api/" + kind + "/" + id + "/messages");
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({
      items: [{ reply: original }, { reply: original }, { reply: null }],
    });
    expect(query.select.mock.calls[0][0]).not.toContain("reply:messages");
    expect(query.eq).toHaveBeenLastCalledWith(
      kind === "rooms" ? "room_id" : "conversation_id",
      id,
    );
    expect(query.in).toHaveBeenCalledTimes(1);
    expect(query.in).toHaveBeenCalledWith("id", ["a", "hidden"]);
  },
);
