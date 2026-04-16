const API_URL = "/api";

/* ============================================================
   Universal Response Handler
============================================================ */
const handleResponse = async (response) => {
  try {
    const isJSON = response.headers.get("content-type")?.includes("application/json");
    const data = isJSON ? await response.json() : null;

    if (!response.ok) return { error: data?.message || "Server returned an error" };
    return data;
  } catch (error) {
    console.error("Response parsing error:", error);
    return { error: "Failed to parse server response" };
  }
};

/* ============================================================
   Auth Header
============================================================ */
const authHeader = (token) => ({
  "Content-Type": "application/json",
  Authorization: `Bearer ${token}`,
});

/* ============================================================
   MATERIALS CRUD
============================================================ */
export const getMaterials = async (token) => {
  if (!token) return { materials: [], error: "Missing token" };
  try {
    const res = await fetch(`${API_URL}/materials`, { headers: authHeader(token) });
    const data = await handleResponse(res);
    // Standardized wrap handled here
    const list = data.success ? data.data : (data.materials || data || []);
    return { materials: list, error: data.error || (data.success ? null : data.message) };
  } catch (error) {
    return { materials: [], error: error.message };
  }
};

export const createMaterial = async (token, materialData) => {
  if (!token) return { error: "Missing token" };
  try {
    const res = await fetch(`${API_URL}/materials`, {
      method: "POST",
      headers: authHeader(token),
      body: JSON.stringify(materialData),
    });
    return await handleResponse(res);
  } catch (error) {
    return { error: error.message };
  }
};

export const updateMaterial = async (token, id, materialData) => {
  if (!token) return { error: "Missing token" };
  try {
    const res = await fetch(`${API_URL}/materials/${id}`, {
      method: "PUT",
      headers: authHeader(token),
      body: JSON.stringify(materialData),
    });
    return await handleResponse(res);
  } catch (error) {
    return { error: error.message };
  }
};

export const deleteMaterial = async (token, id) => {
  if (!token) return { error: "Missing token" };
  try {
    const res = await fetch(`${API_URL}/materials/${id}`, {
      method: "DELETE",
      headers: authHeader(token),
    });
    return await handleResponse(res);
  } catch (error) {
    return { error: error.message };
  }
};
