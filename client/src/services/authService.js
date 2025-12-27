const API_URL = "http://localhost:5000/api/auth";

/**
 * Send OTP to email
 * @param {string} email
 */
export const sendOtp = async (email) => {
  if (!email) return { success: false, message: "Email is required." };

  try {
    const response = await fetch(`${API_URL}/send-otp`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
    });

    const data = await response.json();

    if (response.ok) {
      return { success: true, message: data.message || "OTP sent successfully." };
    } else if (response.status === 400) {
      return { success: false, message: data.message || "Invalid email or already registered." };
    } else {
      return { success: false, message: data.message || "Failed to send OTP." };
    }
  } catch (error) {
    console.error("Send OTP error:", error);
    return { success: false, message: "Server error. Could not send OTP." };
  }
};

/**
 * Verify OTP
 * @param {string} email
 * @param {string} otp
 */
export const verifyOtp = async (email, otp) => {
  if (!email || !otp) return { success: false, message: "Email and OTP are required." };

  try {
    const response = await fetch(`${API_URL}/verify-otp`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, otp }),
    });

    const data = await response.json();

    if (response.ok) {
      return { success: true, message: data.message || "OTP verified successfully." };
    } else if (response.status === 400) {
      return { success: false, message: data.message || "Invalid OTP or expired." };
    } else {
      return { success: false, message: data.message || "OTP verification failed." };
    }
  } catch (error) {
    console.error("Verify OTP error:", error);
    return { success: false, message: "Server error. Could not verify OTP." };
  }
};

/**
 * Register a new user (after OTP verified)
 * @param {object} formData
 */
export const registerUser = async (formData) => {
  const { name, email, password } = formData;
  if (!name || !email || !password) {
    return { success: false, message: "Name, email, and password are required." };
  }

  try {
    const response = await fetch(`${API_URL}/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(formData),
    });

    const data = await response.json();

    if (response.ok) {
      // Store token and user
      if (data.token && data.user) {
        localStorage.setItem("token", data.token);
        localStorage.setItem("user", JSON.stringify(data.user));
      }
      return { success: true, message: data.message || "Registration successful.", token: data.token, user: data.user };
    } else if (response.status === 400) {
      return { success: false, message: data.message || "Please verify OTP before registration." };
    } else {
      return { success: false, message: data.message || "Registration failed." };
    }
  } catch (error) {
    console.error("Registration error:", error);
    return { success: false, message: "Server error. Please try again later." };
  }
};

/**
 * Login user
 * @param {string} email
 * @param {string} password
 */
export const loginUser = async (email, password) => {
  if (!email || !password) return { success: false, message: "Email and password are required." };

  try {
    const response = await fetch(`${API_URL}/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });

    const data = await response.json();

    if (response.ok) {
      // Store token and user
      if (data.token && data.user) {
        localStorage.setItem("token", data.token);
        localStorage.setItem("user", JSON.stringify(data.user));
      }
      return { success: true, message: data.message || "Login successful.", token: data.token, user: data.user };
    } else if (response.status === 400) {
      return { success: false, message: data.message || "Invalid credentials." };
    } else if (response.status === 404) {
      return { success: false, message: data.message || "User not found." };
    } else {
      return { success: false, message: data.message || "Login failed." };
    }
  } catch (error) {
    console.error("Login error:", error);
    return { success: false, message: "Server error. Please try again later." };
  }
};

/**
 * Get user profile
 * @param {string} token
 */
export const getProfile = async (token) => {
  if (!token) return { success: false, message: "Token is required." };

  try {
    const response = await fetch(`${API_URL}/me`, {
      method: "GET",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    });

    const data = await response.json();

    if (response.ok) {
      return { success: true, user: data.user || null, message: data.message || "Profile fetched successfully." };
    } else if (response.status === 401) {
      return { success: false, message: data.message || "Unauthorized. Please login again." };
    } else {
      return { success: false, message: data.message || "Failed to fetch profile." };
    }
  } catch (error) {
    console.error("Get profile error:", error);
    return { success: false, message: "Server error. Could not fetch profile." };
  }
};

/**
 * Logout user
 */
export const logoutUser = () => {
  localStorage.removeItem("token");
  localStorage.removeItem("user");
};
/**
 * Reset password after OTP verification
 */
export const resetPassword = async (email, password) => {
  if (!email || !password)
    return { success: false, message: "Email and password required." };

  try {
    const response = await fetch(`${API_URL}/reset-password`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });

    const data = await response.json();

    return response.ok
      ? { success: true, message: data.message }
      : { success: false, message: data.message };
  } catch (error) {
    return { success: false, message: "Server error." };
  }
};
