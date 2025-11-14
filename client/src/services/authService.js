const API_URL = "http://localhost:5000/api/auth";

/**
 * Login a user
 * @param {string} email
 * @param {string} password
 */
export const loginUser = async (email, password) => {
  try {
    const response = await fetch(`${API_URL}/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });

    const data = await response.json();

    if (!response.ok) {
      return { success: false, message: data.message || "Login failed." };
    }

    localStorage.setItem("token", data.token);
    localStorage.setItem("user", JSON.stringify(data.user));

    return { success: true, message: "Login successful.", token: data.token, user: data.user };
  } catch (error) {
    console.error("Login error:", error);
    return { success: false, message: "Server error. Please try again." };
  }
};

/**
 * Register a new user
 * @param {object} formData
 */
export const registerUser = async (formData) => {
  try {
    const response = await fetch(`${API_URL}/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(formData),
    });

    const data = await response.json();

    if (!response.ok) {
      return { success: false, message: data.message || "Registration failed." };
    }

    localStorage.setItem("token", data.token);
    localStorage.setItem("user", JSON.stringify(data.user));

    return { success: true, message: "Registration successful.", token: data.token, user: data.user };
  } catch (error) {
    console.error("Registration error:", error);
    return { success: false, message: "Server error. Please try again." };
  }
};

/**
 * Get user profile using token
 * @param {string} token
 */
export const getProfile = async (token) => {
  try {
    const response = await fetch(`${API_URL}/me`, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
    });

    const data = await response.json();
    return data; // { success: true, user: {...} } or { success: false, message: ... }
  } catch (err) {
    console.error("Get profile error:", err);
    return { success: false, message: "Failed to fetch profile." };
  }
};

/**
 * Logout the user
 * Clears local storage
 */
export const logoutUser = () => {
  try {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
  } catch (err) {
    console.error("Logout error:", err);
  }
};

