const ML_SERVICE_URL = process.env.ML_SERVICE_URL || "http://127.0.0.1:8000";

/**
 * Sends a request to the Python FastAPI ML microservice.
 * Supports both GET and POST. Returns null if offline for graceful handling.
 */
async function callMLService(endpoint, payload) {
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 5000); // 5 second timeout

    const isGet = payload === undefined || payload === null;
    const res = await fetch(`${ML_SERVICE_URL}${endpoint}`, {
      method: isGet ? "GET" : "POST",
      headers: { "Content-Type": "application/json" },
      body: isGet ? undefined : JSON.stringify(payload),
      signal: controller.signal,
    });
    clearTimeout(timeoutId);

    if (!res.ok) return null;
    return await res.json();
  } catch (_err) {
    return null;
  }
}

module.exports = { callMLService };
