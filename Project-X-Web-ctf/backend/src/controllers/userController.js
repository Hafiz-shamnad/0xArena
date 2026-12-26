/**
 * User Controller (ESM + Secured + Optimized)
 */

import prisma from "../config/db.js";
import { visibleSolves } from "../services/eventService.js";

/* -------------------------------------------------------------------------- */
/*                       Create or Fetch Existing User                         */
/* -------------------------------------------------------------------------- */

export async function createOrGetUser(req, res) {
  try {
    const { username } = req.body;

    if (!username || typeof username !== "string" || !username.trim()) {
      return res.status(400).json({ error: "Valid username is required" });
    }

    const clean = username.trim();

    let user = await prisma.user.findUnique({
      where: { username: clean },
      select: { id: true, username: true, createdAt: true },
    });

    if (!user) {
      user = await prisma.user.create({
        data: { username: clean },
        select: { id: true, username: true, createdAt: true },
      });
    }

    return res.json(user);
  } catch (error) {
    console.error("createOrGetUser error:", error);
    return res.status(500).json({ error: "Internal server error" });
  }
}

/* -------------------------------------------------------------------------- */
/*                               Get User Profile                              */
/* -------------------------------------------------------------------------- */

export async function getUser(req, res) {
  try {
    const { username } = req.params;

    if (!username || typeof username !== "string") {
      return res.status(400).json({ error: "Invalid username" });
    }

    const clean = username.trim();

    // Players always see their own latest solves
    const where = req.user?.username === clean ? {} : await visibleSolves(req);

    const user = await prisma.user.findUnique({
      where: { username: clean },
      include: {
        solved: {
          where,
          include: { challenge: true },
          orderBy: { solvedAt: "asc" },  // ✅ Using solvedAt
        },
      },
    });

    if (!user) {
      return res.json({
        id: null,
        username: clean,
        solved: [],
      });
    }

    return res.json({
      id: user.id,
      username: user.username,
      solved: user.solved ?? [],
    });
  } catch (error) {
    console.error("getUser error:", error);
    return res.status(500).json({ error: "Internal server error" });
  }
}

export default {
  createOrGetUser,
  getUser,
};
