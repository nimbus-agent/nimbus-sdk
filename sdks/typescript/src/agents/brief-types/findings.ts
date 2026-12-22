/**
 * The rows of the expert, impact, catchup, janitor, preflight and conflict briefs.
 *
 * @moduleStability stable
 */

import type { Evidence } from "./base.js";

export type ExpertFinding = {
  personId: string;
  displayName: string;
  evidence: Evidence[];
  score: number;
  confidence: "high" | "medium" | "low";
};

export type ImpactFinding = {
  category: "service" | "pipeline" | "dashboard" | "oncall_rotation" | "downstream_repo";
  affectedItemId: string;
  affectedTitle: string;
  serviceId: string;
  hops: number;
  pathSummary: string;
};

export type CatchupItem = {
  itemId: string;
  title: string;
  modifiedAt: number;
  relevanceScore: number;
  relevanceReasons: string[];
};

export type CatchupSection = {
  serviceId: string;
  totalItemsInWindow: number;
  items: CatchupItem[];
};

export type JanitorPeerTouch = {
  peerId: string;
  who: string | null;
  lastSeenDaysAgo: number | null;
};

export type PreflightDownstream = {
  peerId: string;
  who: string | null;
  status: "pass" | "fail" | "declined" | "not_configured";
  summary: string;
};

export type ConflictType = "open_pr" | "assigned_ticket" | "recent_commit" | "open_branch";
