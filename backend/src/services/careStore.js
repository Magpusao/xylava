import fs from "node:fs";
import path from "node:path";
import { BACKEND_ROOT } from "../config.js";

const DEFAULT_CARE_PATH = path.join(BACKEND_ROOT, "data", "plants_care.json");

function normalizeText(value) {
  return String(value || "").trim().toLowerCase();
}

function extractBinomial(name) {
  const parts = normalizeText(name).split(/\s+/).filter(Boolean);
  return parts.length >= 2 ? `${parts[0]} ${parts[1]}` : parts[0] || "";
}

/**
 * In-memory index over `data/plants_care.json` for fast search and scientific-name lookup.
 */
export function createCareStore(jsonPath = DEFAULT_CARE_PATH) {
  const plants = JSON.parse(fs.readFileSync(jsonPath, "utf8"));

  return {
    searchPlants(query) {
      const q = normalizeText(query);
      if (!q) {
        return [];
      }

      return plants.filter((plant) => {
        const haystacks = [
          plant.scientific_name,
          ...(plant.synonyms || []),
          ...(plant.common_names || [])
        ];
        return haystacks.some((item) => normalizeText(item).includes(q));
      });
    },

    findByScientificName(name) {
      const target = normalizeText(name);
      if (!target) {
        return null;
      }

      const exactMatch = plants.find((plant) => {
        const names = [plant.scientific_name, ...(plant.synonyms || [])];
        return names.some((candidate) => normalizeText(candidate) === target);
      });
      if (exactMatch) {
        return exactMatch;
      }

      const binomial = extractBinomial(target);
      if (!binomial) {
        return null;
      }

      return (
        plants.find((plant) => {
          const names = [plant.scientific_name, ...(plant.synonyms || [])];
          return names.some((candidate) => extractBinomial(candidate) === binomial);
        }) || null
      );
    },

    buildFallbackCareProfile(scientificName, commonNames = []) {
      return {
        id: normalizeText(scientificName).replace(/[^a-z0-9]+/g, "-") || "unknown-species",
        scientific_name: scientificName,
        synonyms: [],
        common_names: commonNames,
        family: null,
        is_fallback: true,
        watering: {
          frequency: "Every 7 days (default estimate)",
          interval_days: 7,
          instructions: "Check the top 1-2 inches of soil and water thoroughly once dry. Ensure the pot drains freely."
        },
        sunlight: {
          level: "Bright indirect light",
          details: "Start in bright filtered light and adjust based on leaf response."
        },
        soil_mix: "Well-draining indoor potting mix amended with perlite.",
        humidity: "40-60%",
        temperature_c: "18-26",
        toxicity: {
          pets: "Unknown — keep out of reach of pets until verified",
          humans: "Unknown — do not ingest"
        },
        common_issues: [],
        note: "Species not found in local plants_care.json; returning safe baseline indoor care guidance."
      };
    }
  };
}
