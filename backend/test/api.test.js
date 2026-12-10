import { afterEach, describe, it } from "node:test";
import assert from "node:assert/strict";
import { createApp } from "../src/app.js";

// Valid 1x1 transparent PNG bytes
const SAMPLE_PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
  "base64"
);

const BASE_CONFIG = {
  port: 0,
  allowedOrigins: ["http://localhost:5173"],
  plantnetApiKey: "test-plantnet-key",
  plantnetBaseUrl: "https://my-api.plantnet.org",
  diseaseModelMode: "mock",
  diseaseModelWeightsPath: "",
  databasePath: ":memory:"
};

let activeCleanups = [];

async function startTestServer(options = {}) {
  const { app, close } = createApp({
    dbPath: ":memory:",
    config: { ...BASE_CONFIG, ...(options.config || {}) },
    plantnetService: options.plantnetService
  });

  const server = await new Promise((resolve) => {
    const srv = app.listen(0, "127.0.0.1", () => resolve(srv));
  });

  const address = server.address();
  const baseUrl = `http://127.0.0.1:${address.port}`;

  activeCleanups.push(async () => {
    await new Promise((resolve, reject) => {
      server.close((err) => (err ? reject(err) : resolve()));
    });
    close();
  });

  return baseUrl;
}

afterEach(async () => {
  while (activeCleanups.length > 0) {
    const cleanup = activeCleanups.pop();
    await cleanup();
  }
});

describe("Xylava Plant-Care API Gateway", () => {
  it("GET /api/plants/search matches scientific name, common name, and validates query", async () => {
    const baseUrl = await startTestServer();

    const monsteraRes = await fetch(`${baseUrl}/api/plants/search?q=monstera`);
    assert.equal(monsteraRes.status, 200);
    const monsteraBody = await monsteraRes.json();
    assert.equal(monsteraBody.count, 1);
    assert.equal(monsteraBody.results[0].scientific_name, "Monstera deliciosa");
    assert.equal(monsteraBody.results[0].watering.interval_days, 7);

    const snakeRes = await fetch(`${baseUrl}/api/plants/search?q=snake`);
    assert.equal(snakeRes.status, 200);
    const snakeBody = await snakeRes.json();
    assert.equal(snakeBody.count, 1);
    assert.equal(snakeBody.results[0].scientific_name, "Sansevieria trifasciata");

    const badRes = await fetch(`${baseUrl}/api/plants/search`);
    assert.equal(badRes.status, 400);
  });

  it("POST /api/plants/identify joins Pl@ntNet match with local care profile via synonym and uses fallback for unknown species", async () => {
    const mockPlantnet = {
      async identifySpecies({ filename }) {
        if (filename.includes("unknown")) {
          return {
            candidates: [
              {
                scientific_name: "Rosa canina",
                common_names: ["Dog Rose"],
                family: "Rosaceae",
                confidence: 0.91
              }
            ],
            remaining_requests: 499
          };
        }
        return {
          candidates: [
            {
              scientific_name: "Dracaena trifasciata",
              common_names: ["Snake Plant"],
              family: "Asparagaceae",
              confidence: 0.94
            }
          ],
          remaining_requests: 498
        };
      },
      async identifyDisease() {
        throw new Error("not used");
      }
    };

    const baseUrl = await startTestServer({ plantnetService: mockPlantnet });

    // 1) Synonym match -> Sansevieria trifasciata in local DB
    const formLocal = new FormData();
    formLocal.append("image", new Blob([SAMPLE_PNG], { type: "image/png" }), "snake.png");
    const localRes = await fetch(`${baseUrl}/api/plants/identify`, {
      method: "POST",
      body: formLocal
    });
    assert.equal(localRes.status, 200);
    const localBody = await localRes.json();
    assert.equal(localBody.top_match.scientific_name, "Dracaena trifasciata");
    assert.equal(localBody.care_profile_source, "local_database");
    assert.equal(localBody.care_profile.scientific_name, "Sansevieria trifasciata");
    assert.equal(localBody.care_profile.watering.interval_days, 14);

    // 2) Unknown species -> fallback care template
    const formUnknown = new FormData();
    formUnknown.append("image", new Blob([SAMPLE_PNG], { type: "image/png" }), "unknown.png");
    const unknownRes = await fetch(`${baseUrl}/api/plants/identify`, {
      method: "POST",
      body: formUnknown
    });
    assert.equal(unknownRes.status, 200);
    const unknownBody = await unknownRes.json();
    assert.equal(unknownBody.care_profile_source, "fallback_template");
    assert.equal(unknownBody.care_profile.is_fallback, true);
    assert.equal(unknownBody.care_profile.scientific_name, "Rosa canina");

    // 3) Invalid MIME type -> 400
    const badForm = new FormData();
    badForm.append("image", new Blob(["hello"], { type: "text/plain" }), "note.txt");
    const badRes = await fetch(`${baseUrl}/api/plants/identify`, {
      method: "POST",
      body: badForm
    });
    assert.equal(badRes.status, 400);
  });

  it("POST /api/plants/identify returns 503 when PLANTNET_API_KEY is missing", async () => {
    const baseUrl = await startTestServer({
      config: { plantnetApiKey: "" }
    });

    const form = new FormData();
    form.append("image", new Blob([SAMPLE_PNG], { type: "image/png" }), "leaf.png");
    const res = await fetch(`${baseUrl}/api/plants/identify`, {
      method: "POST",
      body: form
    });
    assert.equal(res.status, 503);
    const body = await res.json();
    assert.match(body.error, /PLANTNET_API_KEY/);
  });

  it("POST /api/plants/diagnose supports mock mode and plantnet mode with treatment guide join", async () => {
    // 1) Mock mode
    const mockUrl = await startTestServer({
      config: { diseaseModelMode: "mock" }
    });

    const mildewForm = new FormData();
    mildewForm.append("image", new Blob([SAMPLE_PNG], { type: "image/png" }), "leaf_mildew.png");
    const mildewRes = await fetch(`${mockUrl}/api/plants/diagnose`, {
      method: "POST",
      body: mildewForm
    });
    assert.equal(mildewRes.status, 200);
    const mildewBody = await mildewRes.json();
    assert.equal(mildewBody.provider, "mock");
    assert.equal(mildewBody.diagnosis.code, "powdery_mildew");
    assert.ok(Array.isArray(mildewBody.symptoms) && mildewBody.symptoms.length > 0);
    assert.ok(mildewBody.how_to_save.immediate_action);
    assert.ok(Array.isArray(mildewBody.prevention) && mildewBody.prevention.length > 0);

    // 2) Pl@ntNet disease mode
    const plantnetUrl = await startTestServer({
      config: { diseaseModelMode: "plantnet" },
      plantnetService: {
        async identifySpecies() {
          throw new Error("not used");
        },
        async identifyDisease() {
          return {
            top_disease: {
              label: "Two-spotted spider mite (Tetranychus urticae)",
              description: "Fine webbing and leaf stippling",
              confidence: 0.89
            },
            remaining_requests: 497
          };
        }
      }
    });

    const miteForm = new FormData();
    miteForm.append("image", new Blob([SAMPLE_PNG], { type: "image/png" }), "leaf.png");
    const miteRes = await fetch(`${plantnetUrl}/api/plants/diagnose`, {
      method: "POST",
      body: miteForm
    });
    assert.equal(miteRes.status, 200);
    const miteBody = await miteRes.json();
    assert.equal(miteBody.provider, "plantnet");
    assert.equal(miteBody.diagnosis.code, "spider_mites");
    assert.equal(miteBody.diagnosis.confidence, 0.89);
  });

  it("POST /api/my-plants and GET /api/my-plants persist to SQLite and calculate next_watering_date", async () => {
    const baseUrl = await startTestServer();

    const createRes = await fetch(`${baseUrl}/api/my-plants`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        scientific_name: "Monstera deliciosa",
        nickname: "Desk Monstera",
        last_watered_date: "2026-12-10"
      })
    });
    assert.equal(createRes.status, 201);
    const created = await createRes.json();
    assert.equal(created.plant.nickname, "Desk Monstera");
    assert.equal(created.plant.watering_interval_days, 7);
    assert.equal(created.plant.next_watering_date, "2026-12-17");
    assert.equal(created.plant.care_profile.family, "Araceae");

    const listRes = await fetch(`${baseUrl}/api/my-plants`);
    assert.equal(listRes.status, 200);
    const listed = await listRes.json();
    assert.equal(listed.count, 1);
    assert.equal(listed.plants[0].nickname, "Desk Monstera");
    assert.equal(listed.plants[0].next_watering_date, "2026-12-17");

    const invalidRes = await fetch(`${baseUrl}/api/my-plants`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ nickname: "No Species" })
    });
    assert.equal(invalidRes.status, 400);
  });
});
