/**
 * The event timer: one event at a time, kept in the Event table.
 * Without an event the arena is always open.
 */

import prisma from "../config/db.js";

export function describeEvent(event, now = new Date()) {
  if (!event) return { event: null, status: "none", frozen: false };

  const status = now < event.startAt ? "upcoming" : now < event.endAt ? "running" : "ended";
  // Final scores show as soon as the event ends
  const frozen = status === "running" && event.freezeAt !== null && now >= event.freezeAt;

  return { event, status, frozen };
}

export async function getEventState() {
  return describeEvent(await prisma.event.findFirst({ orderBy: { id: "desc" } }));
}

/** Why flags and environments are closed right now, or null when they are open */
export function closedReason({ status }) {
  if (status === "upcoming") return "The event has not started yet.";
  if (status === "ended") return "The event has ended.";
  return null;
}

/** Challenges stay secret until the start, except for admins */
export async function challengesHidden(req) {
  return req.user?.role !== "admin" && (await getEventState()).status === "upcoming";
}

/**
 * Prisma filter for solves this visitor may see. While the leaderboard is
 * frozen, newer solves are left out for everyone except admins.
 */
export async function visibleSolves(req) {
  if (req.user?.role === "admin") return {};
  const { event, frozen } = await getEventState();
  return frozen ? { solvedAt: { lt: event.freezeAt } } : {};
}
