import fs from "node:fs";
import path from "node:path";
import { BACKEND_ROOT } from "../config.js";
import { AppError } from "../middleware/errorHandler.js";

const DEFAULT_TREATMENTS_PATH = path.join(BACKEND_ROOT, "data", "disease_treatments.json");

/**
 * Pluggable local PlantVillage CNN / MobileNetV2 inference hook.
 *
 * How to plug in your local ML model weights:
 * 1. Set `DISEASE_MODEL_MODE=local` and `DISEASE_MODEL_WEIGHTS_PATH=./models/plantvillage_mobilenetv2.onnx` in `.env`.
 * 2. Install `onnxruntime-node` (or spawn a local Python PyTorch/TensorFlow worker script) and run inference on `imageBuffer` here.
 * 3. Return `{ code, label, confidence }` where `code` matches an entry in `backend/data/disease_treatments.json`.
 */
async function runLocalModelInference(_imageBuffer, weightsPath) {
  throw new AppError(
    501,
    `Local ML inference is not wired yet for weights "${weightsPath}". Implement runLocalModelInference() in backend/src/services/diagnosisService.js or set DISEASE_MODEL_MODE=mock or plantnet.`
  );
}

function detectMockDiseaseCode(filename = "") {
  const lower = filename.toLowerCase();
  if (lower.includes("root")) return "root_rot";
  if (lower.includes("mildew") || lower.includes("powder")) return "powdery_mildew";
  if (lower.includes("mite") || lower.includes("web")) return "spider_mites";
  if (lower.includes("healthy") || /(^|[^a-z])ok([^a-z]|$)/.test(lower)) return "healthy";
  return "leaf_spot";
}

function findTreatmentByPrediction(treatments, codeOrLabel) {
  const needle = String(codeOrLabel || "").trim().toLowerCase();
  if (!needle) {
    return null;
  }

  return (
    treatments.find((entry) => {
      if (entry.code.toLowerCase() === needle || entry.name.toLowerCase() === needle) {
        return true;
      }
      return (entry.aliases || []).some(
        (alias) => needle.includes(alias.toLowerCase()) || alias.toLowerCase().includes(needle)
      );
    }) || null
  );
}

function buildGenericTreatment(label) {
  return {
    code: "unclassified_condition",
    name: label,
    category: "unknown",
    severity: "unknown",
    symptoms: ["Visible foliage stress or discoloration detected"],
    how_to_save: {
      immediate_action: "Isolate the plant from others and inspect leaves, stems, and roots for moisture stress or pests.",
      organic_treatment: "Remove heavily damaged leaves with sterilized shears and wipe foliage gently with a damp cloth.",
      chemical_treatment: "Consult a local nursery before applying targeted fungicides or pesticides."
    },
    prevention: [
      "Keep watering balanced and ensure pots drain freely.",
      "Maintain good airflow and quarantine newly acquired plants."
    ]
  };
}

/**
 * Disease diagnosis service supporting three modes via `DISEASE_MODEL_MODE`:
 * - `mock`: immediate filename-hinted prediction without ML weights or API credits
 * - `plantnet`: calls Pl@ntNet `/v2/diseases/identify` using `PLANTNET_API_KEY`
 * - `local`: invokes `runLocalModelInference()` with `DISEASE_MODEL_WEIGHTS_PATH`
 */
export function createDiagnosisService({
  mode = "mock",
  weightsPath = "",
  plantnetService,
  treatmentsPath = DEFAULT_TREATMENTS_PATH
}) {
  const treatments = JSON.parse(fs.readFileSync(treatmentsPath, "utf8"));

  return {
    async diagnose({ buffer, filename, mimetype }) {
      let predictedCode = null;
      let predictedLabel = null;
      let confidence = 0;
      let provider = mode;
      let remainingRequests = null;

      if (mode === "mock") {
        predictedCode = detectMockDiseaseCode(filename);
        confidence = 0.87;
      } else if (mode === "plantnet") {
        const result = await plantnetService.identifyDisease({
          buffer,
          filename,
          mimetype,
          organs: "leaf"
        });
        predictedLabel = result.top_disease.label;
        confidence = result.top_disease.confidence;
        remainingRequests = result.remaining_requests;
      } else if (mode === "local") {
        if (!weightsPath || !fs.existsSync(weightsPath)) {
          throw new AppError(
            503,
            "DISEASE_MODEL_WEIGHTS_PATH is missing or does not exist. Provide valid model weights or switch DISEASE_MODEL_MODE to mock/plantnet."
          );
        }
        const prediction = await runLocalModelInference(buffer, weightsPath);
        predictedCode = prediction.code;
        predictedLabel = prediction.label;
        confidence = prediction.confidence;
      } else {
        throw new AppError(
          500,
          `Unsupported DISEASE_MODEL_MODE "${mode}". Expected "mock", "plantnet", or "local".`
        );
      }

      const matched =
        findTreatmentByPrediction(treatments, predictedCode) ||
        findTreatmentByPrediction(treatments, predictedLabel) ||
        buildGenericTreatment(predictedLabel || predictedCode || "Unknown condition");

      return {
        provider,
        diagnosis: {
          code: matched.code,
          name: matched.name,
          raw_label: predictedLabel || matched.name,
          category: matched.category,
          severity: matched.severity,
          confidence
        },
        symptoms: matched.symptoms,
        how_to_save: matched.how_to_save,
        prevention: matched.prevention,
        ...(remainingRequests !== null ? { remaining_requests: remainingRequests } : {})
      };
    }
  };
}
