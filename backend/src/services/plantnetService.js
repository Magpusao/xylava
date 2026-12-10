import { AppError } from "../middleware/errorHandler.js";

/**
 * Client wrapper for the Pl@ntNet v2 REST API (`/v2/identify/all` and `/v2/diseases/identify`).
 * Expects `PLANTNET_API_KEY` from `.env`. Never includes the API key in thrown errors.
 */
export function createPlantnetService({ apiKey, baseUrl, fetchImpl = fetch }) {
  async function postPlantnetMultipart(endpointPath, { buffer, filename, mimetype, organs }) {
    if (!apiKey) {
      throw new AppError(
        503,
        "PLANTNET_API_KEY is not configured. Paste your key into .env to enable Pl@ntNet identification."
      );
    }

    const form = new FormData();
    const blob = new Blob([buffer], { type: mimetype || "image/jpeg" });
    form.append("images", blob, filename || "plant.jpg");
    form.append("organs", organs || "auto");

    const url = `${baseUrl}${endpointPath}?api-key=${encodeURIComponent(apiKey)}`;

    let response;
    try {
      response = await fetchImpl(url, {
        method: "POST",
        body: form
      });
    } catch (networkErr) {
      throw new AppError(502, `Unable to reach Pl@ntNet API: ${networkErr.message}`);
    }

    const rawText = await response.text();
    let data = null;
    try {
      data = rawText ? JSON.parse(rawText) : null;
    } catch {
      data = null;
    }

    if (!response.ok) {
      const upstreamMessage = data?.message || data?.error || response.statusText || "Upstream request failed";
      const mappedStatus =
        response.status === 401 || response.status === 403
          ? 502
          : response.status === 404
            ? 404
            : response.status === 429
              ? 429
              : 502;

      throw new AppError(mappedStatus, `Pl@ntNet API error (${response.status}): ${upstreamMessage}`);
    }

    return data || {};
  }

  return {
    async identifySpecies({ buffer, filename, mimetype, organs = "auto" }) {
      const data = await postPlantnetMultipart("/v2/identify/all", {
        buffer,
        filename,
        mimetype,
        organs
      });

      const candidates = (data.results || []).slice(0, 5).map((item) => ({
        scientific_name:
          item?.species?.scientificNameWithoutAuthor ||
          item?.species?.scientificName ||
          "Unknown species",
        common_names: item?.species?.commonNames || [],
        family: item?.species?.family?.scientificNameWithoutAuthor || null,
        confidence: Number(item?.score ?? 0)
      }));

      if (candidates.length === 0) {
        throw new AppError(404, "Pl@ntNet could not match any plant species from the uploaded image.");
      }

      return {
        candidates,
        remaining_requests: data.remainingIdentificationRequests ?? null
      };
    },

    async identifyDisease({ buffer, filename, mimetype, organs = "leaf" }) {
      const data = await postPlantnetMultipart("/v2/diseases/identify", {
        buffer,
        filename,
        mimetype,
        organs
      });

      const top = (data.results || [])[0];
      if (!top) {
        throw new AppError(404, "Pl@ntNet did not return a disease prediction for this image.");
      }

      return {
        top_disease: {
          label: top.name || top.label || top.description || "Unknown condition",
          description: top.description || null,
          confidence: Number(top.score ?? 0)
        },
        remaining_requests: data.remainingIdentificationRequests ?? null
      };
    }
  };
}
