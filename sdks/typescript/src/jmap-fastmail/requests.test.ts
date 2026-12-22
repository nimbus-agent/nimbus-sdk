/** Building JMAP requests and reading their responses. */

import { describe, expect, test } from "bun:test";
import {
  buildGetRequest,
  buildListRequest,
  buildSearchRequest,
  CORE_CAPABILITY,
  extractEmailList,
  MAIL_CAPABILITY,
  methodResponseArgs,
} from "./index.js";

// ─── request builders ─────────────────────────────────────────────────────────

describe("buildListRequest", () => {
  test("queries recent emails then gets their views with capped body values", () => {
    const req = buildListRequest("acc1", 25) as Record<string, unknown>;
    const calls = req["methodCalls"] as unknown[];
    expect((calls[0] as unknown[])[0]).toBe("Email/query");
    expect(((calls[0] as unknown[])[1] as Record<string, unknown>)["limit"]).toBe(25);
    const getArgs = (calls[1] as unknown[])[1] as Record<string, unknown>;
    expect(getArgs["maxBodyValueBytes"]).toBe(2048);
    expect(getArgs["fetchTextBodyValues"]).toBe(true);
  });

  test("includes CORE and MAIL capabilities", () => {
    const req = buildListRequest("acc1", 10) as Record<string, unknown>;
    expect(req["using"]).toEqual([CORE_CAPABILITY, MAIL_CAPABILITY]);
  });

  test("uses a back-reference #ids from the query result", () => {
    const req = buildListRequest("acc1", 10) as Record<string, unknown>;
    const calls = req["methodCalls"] as unknown[];
    const getArgs = (calls[1] as unknown[])[1] as Record<string, unknown>;
    expect(getArgs["#ids"]).toEqual({ resultOf: "q", name: "Email/query", path: "/ids" });
  });
});

describe("buildSearchRequest", () => {
  test("sets a text filter for the query", () => {
    const req = buildSearchRequest("acc1", "invoice", 10) as Record<string, unknown>;
    const queryArgs = ((req["methodCalls"] as unknown[])[0] as unknown[])[1] as Record<
      string,
      unknown
    >;
    expect(queryArgs["filter"]).toEqual({ text: "invoice" });
  });

  test("passes the limit to the query call", () => {
    const req = buildSearchRequest("acc1", "q", 15) as Record<string, unknown>;
    const queryArgs = ((req["methodCalls"] as unknown[])[0] as unknown[])[1] as Record<
      string,
      unknown
    >;
    expect(queryArgs["limit"]).toBe(15);
  });

  // list and search are one builder with one axis of variation. Asserted here because the
  // search request had no coverage of `using` or the `#ids` back-reference at all: those are
  // exactly the members a divergence between the two would silently break, and the failure
  // would be a server-side unresolved-reference error rather than a local one.
  test("differs from the list request only by the query filter", () => {
    const search = buildSearchRequest("acc1", "invoice", 10) as Record<string, unknown>;
    const list = buildListRequest("acc1", 10) as Record<string, unknown>;

    expect(search["using"]).toEqual(list["using"]);
    const searchCalls = search["methodCalls"] as unknown[];
    const listCalls = list["methodCalls"] as unknown[];
    expect(searchCalls[1]).toEqual(listCalls[1]);

    const searchQuery = { ...((searchCalls[0] as unknown[])[1] as Record<string, unknown>) };
    expect(searchQuery["filter"]).toEqual({ text: "invoice" });
    delete searchQuery["filter"];
    expect(searchQuery).toEqual((listCalls[0] as unknown[])[1] as Record<string, unknown>);
  });
});

describe("buildGetRequest", () => {
  test("fetches a single email by id", () => {
    const req = buildGetRequest("acc1", "M7") as Record<string, unknown>;
    const calls = req["methodCalls"] as unknown[];
    const getArgs = (calls[0] as unknown[])[1] as Record<string, unknown>;
    expect(getArgs["ids"]).toEqual(["M7"]);
  });

  test("uses only a single Email/get call", () => {
    const req = buildGetRequest("acc1", "M7") as Record<string, unknown>;
    const calls = req["methodCalls"] as unknown[];
    expect(calls).toHaveLength(1);
    expect((calls[0] as unknown[])[0]).toBe("Email/get");
  });
});

// ─── methodResponseArgs / extractEmailList ────────────────────────────────────

describe("methodResponseArgs", () => {
  const envelope = {
    methodResponses: [
      ["Email/query", { ids: ["M1"] }, "q"],
      ["Email/get", { list: [{ id: "M1" }, { id: "M2" }] }, "e"],
    ],
  };

  test("locates a named response by method name", () => {
    expect(methodResponseArgs(envelope, "Email/query")).toEqual({ ids: ["M1"] });
  });

  test("returns null for unknown method name", () => {
    expect(methodResponseArgs(envelope, "Nope")).toBeNull();
  });

  test("returns null when methodResponses is missing", () => {
    expect(methodResponseArgs({}, "Email/get")).toBeNull();
  });

  test("returns null for null input", () => {
    expect(methodResponseArgs(null, "Email/get")).toBeNull();
  });

  test("returns null when entry args is not a record", () => {
    const env = { methodResponses: [["Email/get", "not-a-record", "e"]] };
    expect(methodResponseArgs(env, "Email/get")).toBeNull();
  });
});

describe("extractEmailList", () => {
  test("returns the Email/get list from a valid envelope", () => {
    const envelope = {
      methodResponses: [
        ["Email/query", { ids: ["M1"] }, "q"],
        ["Email/get", { list: [{ id: "M1" }, { id: "M2" }] }, "e"],
      ],
    };
    expect(extractEmailList(envelope)).toHaveLength(2);
  });

  test("returns [] for empty methodResponses", () => {
    expect(extractEmailList({ methodResponses: [] })).toEqual([]);
  });

  test("returns [] for null input", () => {
    expect(extractEmailList(null)).toEqual([]);
  });

  test("returns [] when list is not an array", () => {
    const env = { methodResponses: [["Email/get", { list: "nope" }, "e"]] };
    expect(extractEmailList(env)).toEqual([]);
  });

  test("returns [] when Email/get has no list field", () => {
    const env = { methodResponses: [["Email/get", {}, "e"]] };
    expect(extractEmailList(env)).toEqual([]);
  });
});
