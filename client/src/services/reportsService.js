const API_URL = "http://localhost:5000/api/reports";

export const getReports = async (token) => {
  try {
    const response = await fetch(`${API_URL}`, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
    });

    const data = await response.json();
    return data;
  } catch (error) {
    return { success: false, message: "Network error occurred." };
  }
};
