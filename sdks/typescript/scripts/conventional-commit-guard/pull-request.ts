/** Reading the pull request: its title, body and base branch, and the commits it carries. */

import type { CarriedCommit } from "../conventional-commit.ts";
import { out } from "./output.ts";

/**
 * GitHub caps this endpoint at 250 commits and paginates at 100. A PR that large is not a
 * stack anyone reviews, but the cap is real: past it, `hasMore` stays true and we would
 * loop forever, so the page count is bounded and truncation is reported rather than hidden.
 */
export const PER_PAGE = 100;
export const MAX_PAGES = 3;

/** Narrow parsed JSON to an object without reaching for `any`. */
function asRecord(value: unknown): Record<string, unknown> | null {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return null;
  }
  return value as Record<string, unknown>;
}

function asString(value: unknown): string | null {
  return typeof value === "string" ? value : null;
}

export interface PullRequestRef {
  readonly number: number;
  readonly title: string;
  readonly baseRef: string;
  /** The PR description. Empty string when GitHub reports no body (it may be `null`). */
  readonly body: string;
}

export async function pullRequestFromEvent(path: string): Promise<PullRequestRef | null> {
  const payload = asRecord(await Bun.file(path).json());
  const pr = payload === null ? null : asRecord(payload["pull_request"]);
  if (pr === null) {
    return null;
  }
  const number = pr["number"];
  const title = asString(pr["title"]);
  const base = asRecord(pr["base"]);
  const baseRef = base === null ? null : asString(base["ref"]);
  if (typeof number !== "number" || title === null || baseRef === null) {
    return null;
  }
  return { number, title, baseRef, body: asString(pr["body"]) ?? "" };
}

export async function pullRequestFromApi(
  apiUrl: string,
  repo: string,
  token: string,
  number: number,
): Promise<PullRequestRef | null> {
  const response = await fetch(`${apiUrl}/repos/${repo}/pulls/${number}`, {
    headers: apiHeaders(token),
  });
  if (!response.ok) {
    out(`error: GET /pulls/${number} returned ${response.status}\n`);
    return null;
  }
  const pr = asRecord(await response.json());
  const title = pr === null ? null : asString(pr["title"]);
  const base = pr === null ? null : asRecord(pr["base"]);
  const baseRef = base === null ? null : asString(base["ref"]);
  if (title === null || baseRef === null) {
    return null;
  }
  return { number, title, baseRef, body: (pr === null ? null : asString(pr["body"])) ?? "" };
}

function apiHeaders(token: string): Record<string, string> {
  return {
    accept: "application/vnd.github+json",
    authorization: `Bearer ${token}`,
    "x-github-api-version": "2022-11-28",
  };
}

export async function fetchCommits(
  apiUrl: string,
  repo: string,
  token: string,
  number: number,
): Promise<{ commits: CarriedCommit[]; truncated: boolean } | null> {
  const commits: CarriedCommit[] = [];
  for (let page = 1; page <= MAX_PAGES; page += 1) {
    const url = `${apiUrl}/repos/${repo}/pulls/${number}/commits?per_page=${PER_PAGE}&page=${page}`;
    const response = await fetch(url, { headers: apiHeaders(token) });
    if (!response.ok) {
      out(`error: GET /pulls/${number}/commits page ${page} returned ${response.status}\n`);
      return null;
    }
    const body: unknown = await response.json();
    if (!Array.isArray(body)) {
      out("error: the commits endpoint did not return an array\n");
      return null;
    }
    for (const entry of body) {
      const record = asRecord(entry);
      const commit = record === null ? null : asRecord(record["commit"]);
      const message = commit === null ? null : asString(commit["message"]);
      const sha = record === null ? null : asString(record["sha"]);
      if (message === null || sha === null) {
        out("error: a commit entry was missing its sha or message\n");
        return null;
      }
      commits.push({ sha, message });
    }
    if (body.length < PER_PAGE) {
      return { commits, truncated: false };
    }
  }
  return { commits, truncated: true };
}
