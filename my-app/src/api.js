const API_BASE = (import.meta.env.VITE_API_BASE_URL || "").replace(/\/+$/, "");

async function requestJson(path, options = {}) {
  let response;
  try {
    response = await fetch(`${API_BASE}${path}`, options);
  } catch {
    throw new Error("Cannot reach the Xylava backend server. Make sure it is running on port 8000.");
  }

  let data;
  const text = await response.text();
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = null;
  }

  if (!response.ok) {
    const message = data?.error || `Request failed with status ${response.status}`;
    throw new Error(message);
  }

  return data;
}

export function getHealth() {
  return requestJson("/api/health");
}

export function searchPlants(query) {
  const encoded = encodeURIComponent(query.trim());
  return requestJson(`/api/plants/search?q=${encoded}`);
}

export function identifyPlant(file, organs = "auto") {
  const form = new FormData();
  form.append("image", file);
  form.append("organs", organs);
  return requestJson("/api/plants/identify", {
    method: "POST",
    body: form
  });
}

export function diagnosePlant(file) {
  const form = new FormData();
  form.append("image", file);
  return requestJson("/api/plants/diagnose", {
    method: "POST",
    body: form
  });
}

export function getMyPlants() {
  return requestJson("/api/my-plants");
}

export function saveMyPlant(payload) {
  return requestJson("/api/my-plants", {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify(payload)
  });
}
