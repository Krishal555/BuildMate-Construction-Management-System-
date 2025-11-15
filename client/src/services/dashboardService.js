const API_URL = "http://localhost:5000/api/dashboard";

/**
 * Helper: Handle JSON or text responses safely
 * @param {Response} response fetch Response object
 * @returns {Promise<Object>} parsed JSON or error object
 */
const handleResponse = async (response) => {
  try {
    const contentType = response.headers.get("content-type");

    if (contentType && contentType.includes("application/json")) {
      const data = await response.json();
      if (!response.ok) {
        return { error: data.message || "Server returned an error" };
      }
      return data;
    } else {
      // Fallback for non-JSON responses
      const text = await response.text();
      console.warn("Non-JSON response:", text);
      return { error: "Invalid server response" };
    }
  } catch (err) {
    console.error("Response parsing error:", err);
    return { error: "Failed to parse server response" };
  }
};

/**
 * Fetch dashboard stats
 * @param {string} token JWT token
 * @returns {Promise<{projects?: number, materials?: number, suppliers?: number, purchaseRequests?: number, error?: string}>}
 */
export const getDashboardStats = async (token) => {
  if (!token) {
    return { error: "Missing authentication token" };
  }

  try {
    const response = await fetch(`${API_URL}/stats`, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
    });

    return await handleResponse(response);
  } catch (err) {
    console.error("Network error fetching dashboard stats:", err);
    return { error: err.message || "Network error" };
  }
};

/**
 * Fetch all projects for dashboard
 * @param {string} token JWT token
 * @returns {Promise<{projects: Array, error?: string}>}
 */
export const getProjects = async (token) => {
  if (!token) {
    return { error: "Missing authentication token" };
  }

  try {
    const response = await fetch(`${API_URL}/projects`, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
    });

    const data = await handleResponse(response);
    // Ensure projects array exists
    return {
      projects: Array.isArray(data.projects) ? data.projects : [],
      error: data.error,
    };
  } catch (err) {
    console.error("Network error fetching projects:", err);
    return { projects: [], error: err.message || "Network error" };
  }
};

/**
 * Fetch materials
 * @param {string} token JWT token
 * @returns {Promise<{materials: Array, error?: string}>}
 */
export const getMaterials = async (token) => {
  if (!token) return { materials: [], error: "Missing authentication token" };

  try {
    const response = await fetch(`${API_URL}/materials`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const data = await handleResponse(response);
    return {
      materials: Array.isArray(data.materials) ? data.materials : [],
      error: data.error,
    };
  } catch (err) {
    console.error("Network error fetching materials:", err);
    return { materials: [], error: err.message || "Network error" };
  }
};

/**
 * Fetch suppliers
 */
export const getSuppliers = async (token) => {
  if (!token) return { suppliers: [], error: "Missing authentication token" };

  try {
    const response = await fetch(`${API_URL}/suppliers`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const data = await handleResponse(response);
    return {
      suppliers: Array.isArray(data.suppliers) ? data.suppliers : [],
      error: data.error,
    };
  } catch (err) {
    console.error("Network error fetching suppliers:", err);
    return { suppliers: [], error: err.message || "Network error" };
  }
};

/**
 * Fetch purchase requests
 */
export const getPurchaseRequests = async (token) => {
  if (!token) return { purchaseRequests: [], error: "Missing authentication token" };

  try {
    const response = await fetch(`${API_URL}/requests`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const data = await handleResponse(response);
    return {
      purchaseRequests: Array.isArray(data.purchaseRequests)
        ? data.purchaseRequests
        : [],
      error: data.error,
    };
  } catch (err) {
    console.error("Network error fetching purchase requests:", err);
    return { purchaseRequests: [], error: err.message || "Network error" };
  }
};
