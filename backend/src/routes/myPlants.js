import express from "express";
import { AppError } from "../middleware/errorHandler.js";
import { todayUtcDate } from "../db.js";

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export function createMyPlantsRouter({ repo, careStore }) {
  const router = express.Router();

  // POST /api/my-plants
  router.post("/", (req, res, next) => {
    try {
      const scientificName = String(req.body?.scientific_name || "").trim();
      if (!scientificName) {
        throw new AppError(400, '"scientific_name" is required.');
      }

      const matchedProfile = careStore.findByScientificName(scientificName);
      const canonicalScientificName = matchedProfile?.scientific_name || scientificName;
      const commonName =
        String(req.body?.common_name || "").trim() ||
        matchedProfile?.common_names?.[0] ||
        null;
      const nickname =
        String(req.body?.nickname || "").trim() ||
        commonName ||
        canonicalScientificName;

      let wateringIntervalDays;
      if (req.body?.watering_interval_days !== undefined && req.body?.watering_interval_days !== null) {
        const parsed = Number(req.body.watering_interval_days);
        if (!Number.isInteger(parsed) || parsed < 1 || parsed > 365) {
          throw new AppError(400, '"watering_interval_days" must be an integer between 1 and 365.');
        }
        wateringIntervalDays = parsed;
      } else {
        wateringIntervalDays = matchedProfile?.watering?.interval_days || 7;
      }

      const lastWateredDate = req.body?.last_watered_date
        ? String(req.body.last_watered_date).trim()
        : todayUtcDate();
      if (!ISO_DATE_RE.test(lastWateredDate)) {
        throw new AppError(400, '"last_watered_date" must use YYYY-MM-DD format.');
      }

      const notes = req.body?.notes ? String(req.body.notes).trim() : null;

      let saved;
      try {
        saved = repo.createPlant({
          nickname,
          scientificName: canonicalScientificName,
          commonName,
          wateringIntervalDays,
          lastWateredDate,
          notes
        });
      } catch (err) {
        throw new AppError(400, err.message);
      }

      const careProfile =
        matchedProfile ||
        careStore.buildFallbackCareProfile(canonicalScientificName, commonName ? [commonName] : []);

      res.status(201).json({
        plant: {
          ...saved,
          care_profile: careProfile
        }
      });
    } catch (err) {
      next(err);
    }
  });

  // GET /api/my-plants
  router.get("/", (_req, res, next) => {
    try {
      const rows = repo.listPlants();
      const plants = rows.map((row) => {
        const matched = careStore.findByScientificName(row.scientific_name);
        const careProfile =
          matched ||
          careStore.buildFallbackCareProfile(
            row.scientific_name,
            row.common_name ? [row.common_name] : []
          );
        return {
          ...row,
          care_profile: careProfile
        };
      });

      res.json({
        count: plants.length,
        plants
      });
    } catch (err) {
      next(err);
    }
  });

  return router;
}
