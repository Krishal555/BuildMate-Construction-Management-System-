// src/services/dashboardService.js
const API_URL = "http://localhost:5000/api/dashboard"; // adjust to your backend route

export const getDashboardStats = async (token) => {
  try {
    const response = await fetch(`${API_URL}/stats`, {
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
    });

    if (!response.ok) {
      throw new Error("Failed to fetch dashboard stats");
    }

    const data = await response.json();
    return data; // expect { projects: 12, materials: 45, suppliers: 8, purchaseRequests: 5 }
  } catch (error) {
    console.error(error);
    return null;
  }
};
