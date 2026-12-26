/**
 * Flag Submission Controller (ESM + Secured + Optimized)
 */

import prisma from "../config/db.js";
import hashFlag from "../utils/hashFlag.js";
import { closedReason, getEventState } from "../services/eventService.js";

const FIRST_SOLVER_BONUS = 0.5;
const POINT_DECAY = 0.05;

// This many wrong flags on one challenge within the window means a wait
const WRONG_LIMIT = 5;
const WRONG_WINDOW_MS = 60_000;
const WAIT_MS = 60_000;

/** Seconds until this player or team may try the challenge again; 0 when they may now */
async function secondsToWait(tx, solver, challengeId) {
  const wrong = await tx.attempt.findMany({
    where: { challengeId, correct: false, user: solver },
    orderBy: { attemptAt: "desc" },
    take: WRONG_LIMIT,
    select: { attemptAt: true }
  });
  if (wrong.length < WRONG_LIMIT) return 0;

  const newest = wrong[0].attemptAt.getTime();
  const oldest = wrong[WRONG_LIMIT - 1].attemptAt.getTime();
  if (newest - oldest > WRONG_WINDOW_MS) return 0;

  return Math.max(0, Math.ceil((newest + WAIT_MS - Date.now()) / 1000));
}

/* -------------------------------------------------------------------------- */
/*                           AUTH HELPER (Cookie Based)                       */
/* -------------------------------------------------------------------------- */

function requireUser(req) {
  if (!req.user?.id) {
    const error = new Error("Unauthorized");
    error.status = 401;
    throw error;
  }
  return req.user.id;
}

/* -------------------------------------------------------------------------- */
/*                       TEAM BAN VALIDATION HELPER                           */
/* -------------------------------------------------------------------------- */

async function checkTeamBan(teamId) {
  if (!teamId) return { blocked: false };

  const team = await prisma.team.findUnique({
    where: { id: teamId },
    select: { bannedUntil: true }
  });

  if (!team || !team.bannedUntil) return { blocked: false };

  const until = new Date(team.bannedUntil);
  const now = new Date();

  // Permanent ban
  if (until.getFullYear() === 9999) {
    return {
      blocked: true,
      response: {
        status: "banned",
        permanent: true,
        message: "Your team is permanently banned."
      }
    };
  }

  // Still banned
  if (until > now) {
    const minutes = Math.ceil((until - now) / 60000);
    return {
      blocked: true,
      response: {
        status: "banned",
        permanent: false,
        bannedUntil: until,
        remainingMinutes: minutes,
        message: `Team banned for ${minutes} more minute(s)`
      }
    };
  }

  // Ban expired → auto-unban
  await prisma.team.update({
    where: { id: teamId },
    data: { bannedUntil: null }
  });

  return { blocked: false };
}

/* -------------------------------------------------------------------------- */
/*                         MAIN FLAG SUBMISSION HANDLER                       */
/* -------------------------------------------------------------------------- */

export async function submitFlag(req, res) {
  try {
    const userId = requireUser(req);

    const { challengeId, flag } = req.body;

    if (!challengeId || !flag || typeof flag !== "string") {
      return res.status(400).json({ error: "challengeId and flag are required" });
    }

    const closed = closedReason(await getEventState());
    if (closed) return res.status(403).json({ status: "closed", error: closed });

    const cid = Number(challengeId);
    if (isNaN(cid)) {
      return res.status(400).json({ error: "Invalid challenge ID" });
    }

    /* ---------------------------------------------------------------------- */
    /* Fetch User (teamId required for scoring)                                */
    /* ---------------------------------------------------------------------- */

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, teamId: true }
    });

    if (!user) return res.status(404).json({ error: "User not found" });

    /* ---------------------------------------------------------------------- */
    /* Team Ban Check                                                         */
    /* ---------------------------------------------------------------------- */

    const banCheck = await checkTeamBan(user.teamId);
    if (banCheck.blocked) {
      return res.status(403).json(banCheck.response);
    }

    /* ---------------------------------------------------------------------- */
    /* Fetch Challenge                                                         */
    /* ---------------------------------------------------------------------- */

    const challenge = await prisma.challenge.findUnique({
      where: { id: cid },
      select: { flagHash: true, points: true, released: true }
    });

    if (!challenge || !challenge.flagHash) {
      return res.status(404).json({ error: "Challenge not found" });
    }

    if (!challenge.released) {
      return res.status(403).json({ error: "Challenge not yet released" });
    }

    const correct = hashFlag(flag) === challenge.flagHash;
    const solver = user.teamId ? { teamId: user.teamId } : { id: userId };
    const lockKey = `flag:${user.teamId ? `team${user.teamId}` : `user${userId}`}:${cid}`;

    // One submission per team and challenge at a time, so sending many at once
    // can neither get around the limit nor score twice
    const reply = await prisma.$transaction(async (tx) => {
      const [{ locked }] = await tx.$queryRaw`
        SELECT pg_try_advisory_xact_lock(hashtext(${lockKey}::text)) AS locked`;
      if (!locked) {
        return {
          code: 429,
          body: { status: "busy", error: "Another flag from your team is being checked. Try again." }
        };
      }

      const existingSolve = await tx.solved.findFirst({
        where: { challengeId: cid, OR: [{ userId }, ...(user.teamId ? [{ teamId: user.teamId }] : [])] }
      });
      if (existingSolve) {
        return {
          code: 200,
          body: {
            status: "already_solved",
            message: "You or your team has already solved this challenge"
          }
        };
      }

      const wait = await secondsToWait(tx, solver, cid);
      if (wait > 0) {
        return {
          code: 429,
          body: { status: "wait", retryAfter: wait, error: "Too many wrong flags for this challenge." }
        };
      }

      await tx.attempt.create({
        data: {
          userId,
          challengeId: cid,
          ip: req.headers["x-forwarded-for"]?.split(",")[0] || req.ip,
          correct
        }
      });

      if (!correct) {
        return {
          code: 200,
          body: {
            status: "incorrect",
            message: "Incorrect flag",
            retryAfter: await secondsToWait(tx, solver, cid)
          }
        };
      }

      const solveCount = await tx.solved.count({ where: { challengeId: cid } });

      let awarded = challenge.points;
      if (solveCount === 0) {
        // First blood bonus
        awarded = Math.ceil(awarded * (1 + FIRST_SOLVER_BONUS));
      } else {
        // Decay formula
        const decay = Math.max(0, 1 - POINT_DECAY * solveCount);
        awarded = Math.max(10, Math.ceil(awarded * decay));
      }

      await tx.solved.create({
        data: { userId, teamId: user.teamId, challengeId: cid, points: awarded }
      });

      return { code: 200, body: { status: "correct", pointsAwarded: awarded } };
    });

    if (reply.body.retryAfter) res.set("Retry-After", String(reply.body.retryAfter));
    return res.status(reply.code).json(reply.body);

  } catch (err) {
    console.error("Flag submit error:", err);
    return res.status(err.status || 500).json({
      error: "Server error submitting flag"
    });
  }
}

export default { submitFlag };
