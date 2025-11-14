const API_URL = "http://localhost:5000/api/dashboard";

/**
 * Fetch dashboard stats
 * @param {string} token JWT token
 * @returns {Promise<{projects?: number, materials?: number, suppliers?: number, purchaseRequests?: number, error?: string}>}
 */
export const getDashboardStats = async (token) => {
  try {
    const response = await fetch(`${API_URL}/stats`, {
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
    });

    // Check if content type is JSON
    const contentType = response.headers.get("content-type");
    let data = null;

    if (contentType && contentType.includes("application/json")) {
      data = await response.json();
    } else {
      // Handle non-JSON response
      const text = await response.text();
      console.warn("Non-JSON response:", text);
      return { error: "Invalid response from server" };
    }

    if (!response.ok) {
      return { error: data.message || "Failed to fetch dashboard stats" };
    }

    return data; // expected stats object
  } catch (error) {
    console.error("Dashboard stats error:", error);
    return { error: error.message || "Network error" };
  }
};
