/**
 * GET /api/location-map — the data behind panel 1's "Location map" page:
 * parents and tutors with a place on the map, their stage or status, and
 * how many have no location. Admin only, read-only. See utils/locationMap.js.
 */
import express from "express";
import mongoose from "mongoose";
import { verifyToken } from "../middleware/authMiddleware.js";
import { locationMapData } from "../utils/locationMap.js";

const router = express.Router();

router.get("/", verifyToken(["admin"]), async (req, res) => {
  try {
    const db = mongoose.connection.db;
    if (!db) return res.status(503).json({ message: "Database not connected yet." });
    res.json(await locationMapData(db));
  } catch (error) {
    console.error("[LocationMap] failed:", error);
    res.status(500).json({ message: "Could not load the location map." });
  }
});

export default router;
