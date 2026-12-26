/**
 * User Routes (ESM + Clean + Secured)
 */

import { Router } from "express";

import {
  createOrGetUser,
  getUser,
} from "../controllers/userController.js";

const router = Router();

/* ---------------------------------------------------------
   PUBLIC ROUTES
--------------------------------------------------------- */

// Create or fetch user by username
router.post("/create", createOrGetUser);

// Get user profile (with solved challenges)
router.get("/:username", getUser);

export default router;
