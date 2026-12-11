import { describe, expect, it, vi } from "vitest";
import { GraphqlResponseError } from "@octokit/graphql";
import { tolerant } from "../src/fetcher.js";

const partial = () =>
  new GraphqlResponseError(
    { method: "POST", url: "/graphql" } as any,
    {},
    {
      data: { user: { nodes: [null, { ok: 1 }] } },
      errors: [{ type: "FORBIDDEN", message: "`Org` forbids access", path: [], extensions: {}, locations: [] }],
    } as any,
  );

describe("tolerant graphql client", () => {
  it("returns partial data instead of throwing on an org-restriction error", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const client = tolerant(async () => { throw partial(); });
    await expect(client("q")).resolves.toEqual({ user: { nodes: [null, { ok: 1 }] } });
    await client("q");
    expect(warn).toHaveBeenCalledTimes(1); // same message warned once
    warn.mockRestore();
  });

  it("still throws non-GraphQL errors", async () => {
    const client = tolerant(async () => { throw new Error("network"); });
    await expect(client("q")).rejects.toThrow("network");
  });
});
