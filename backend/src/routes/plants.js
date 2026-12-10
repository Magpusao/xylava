import express from "express";
import { AppError } from "../middleware/errorHandler.js";
import { uploadPlantImage } from "../middleware/upload.js";

export function createPlantsRouter({ careStore, plantnetService, diagnosisService }) {
  const router = express.Router();

  // GET /api/plants/search?q={query}
  router.get("/search", (req, res, next) => {
    try {
      const query = String(req.query.q || "").trim();
      if (!query) {
        throw new AppError(400, 'Query parameter "q" is required.');
      }

      const results = careStore.searchPlants(query);
      res.json({
        query,
        count: results.length,
        results
      });
    } catch (err) {
      next(err);
    }
  });

  // POST /api/plants/identify
  router.post("/identify", uploadPlantImage, async (req, res, next) => {
    try {
      const organs = String(req.body?.organs || "auto").trim() || "auto";
      const { candidates, remaining_requests } = await plantnetService.identifySpecies({
        buffer: req.file.buffer,
        filename: req.file.originalname,
        mimetype: req.file.mimetype,
        organs
      });

      const topMatch = candidates[0];
      const localProfile = careStore.findByScientificName(topMatch.scientific_name);
      const careProfile =
        localProfile ||
        careStore.buildFallbackCareProfile(topMatch.scientific_name, topMatch.common_names);

      res.json({
        top_match: topMatch,
        candidates,
        care_profile: careProfile,
        care_profile_source: localProfile ? "local_database" : "fallback_template",
        remaining_requests
      });
    } catch (err) {
      next(err);
    }
  });

  // POST /api/plants/diagnose
  router.post("/diagnose", uploadPlantImage, async (req, res, next) => {
    try {
      const result = await diagnosisService.diagnose({
        buffer: req.file.buffer,
        filename: req.file.originalname,
        mimetype: req.file.mimetype
      });
      res.json(result);
    } catch (err) {
      next(err);
    }
  });

  return router;
}
