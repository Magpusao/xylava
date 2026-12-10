import express from "express";
import cors from "cors";
import { loadConfig } from "./config.js";
import { createMyPlantsRepo } from "./db.js";
import { createCareStore } from "./services/careStore.js";
import { createPlantnetService } from "./services/plantnetService.js";
import { createDiagnosisService } from "./services/diagnosisService.js";
import { createPlantsRouter } from "./routes/plants.js";
import { createMyPlantsRouter } from "./routes/myPlants.js";
import { errorHandler, notFoundHandler } from "./middleware/errorHandler.js";

export function createApp(options = {}) {
  const config = options.config || loadConfig();
  const dbPath = options.dbPath || config.databasePath;

  const repo = createMyPlantsRepo(dbPath);
  const careStore = options.careStore || createCareStore();
  const plantnetService =
    options.plantnetService ||
    createPlantnetService({
      apiKey: config.plantnetApiKey,
      baseUrl: config.plantnetBaseUrl
    });
  const diagnosisService =
    options.diagnosisService ||
    createDiagnosisService({
      mode: config.diseaseModelMode,
      weightsPath: config.diseaseModelWeightsPath,
      plantnetService
    });

  const app = express();

  app.use(
    cors({
      origin: config.allowedOrigins.length > 0 ? config.allowedOrigins : true
    })
  );
  app.use(express.json());

  app.get("/api/health", (_req, res) => {
    res.json({
      status: "ok",
      disease_model_mode: config.diseaseModelMode,
      plantnet_configured: Boolean(config.plantnetApiKey)
    });
  });

  app.use("/api/plants", createPlantsRouter({ careStore, plantnetService, diagnosisService }));
  app.use("/api/my-plants", createMyPlantsRouter({ repo, careStore }));

  app.use(notFoundHandler);
  app.use(errorHandler);

  return {
    app,
    config,
    close() {
      repo.close();
    }
  };
}
