import path from "node:path";
import { fileURLToPath } from "node:url";
import dotenv from "dotenv";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const BACKEND_ROOT = path.resolve(__dirname, "..");
export const REPO_ROOT = path.resolve(BACKEND_ROOT, "..");

/**
 * Loads environment variables from the repository root `.env` file
 * (where `PLANTNET_API_KEY` and `DISEASE_MODEL_WEIGHTS_PATH` are defined),
 * and optionally `backend/.env` without overriding root values.
 */
export function loadConfig() {
  dotenv.config({ path: path.resolve(REPO_ROOT, ".env") });
  dotenv.config({ path: path.resolve(BACKEND_ROOT, ".env"), override: false });

  const port = Number.parseInt(process.env.PORT || "8000", 10);
  const allowedOrigins = (process.env.ALLOWED_ORIGINS || "http://localhost:3000,http://localhost:5173")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);

  const rawDbPath = (process.env.DATABASE_PATH || "./data/xylava.db").trim();
  const databasePath =
    rawDbPath === ":memory:"
      ? ":memory:"
      : path.isAbsolute(rawDbPath)
        ? rawDbPath
        : path.resolve(REPO_ROOT, rawDbPath);

  const rawWeightsPath = (process.env.DISEASE_MODEL_WEIGHTS_PATH || "").trim();
  const diseaseModelWeightsPath = rawWeightsPath
    ? path.isAbsolute(rawWeightsPath)
      ? rawWeightsPath
      : path.resolve(REPO_ROOT, rawWeightsPath)
    : "";

  return {
    port: Number.isFinite(port) ? port : 8000,
    allowedOrigins,
    // Paste your key from https://my.plantnet.org/ into root `.env` -> PLANTNET_API_KEY=...
    plantnetApiKey: (process.env.PLANTNET_API_KEY || "").trim(),
    plantnetBaseUrl: (process.env.PLANTNET_BASE_URL || "https://my-api.plantnet.org").replace(/\/+$/, ""),
    // Disease mode: "mock" (immediate testing), "plantnet" (/v2/diseases/identify), or "local" (CNN/MobileNetV2 weights)
    diseaseModelMode: (process.env.DISEASE_MODEL_MODE || "mock").trim().toLowerCase(),
    diseaseModelWeightsPath,
    databasePath
  };
}
