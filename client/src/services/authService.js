const API_URL = "/api/auth";

/**
 * Normalize OTP type (IMPORTANT FIX)
 * Ensures backend always receives a valid value
 */
const normalizeType = (type) => {
  if (type === "forgotPassword") return "forgotPassword";
  return "register"; // default & safe
};

/**
 * ======================
 * SEND OTP
 * ======================
 * @param {string} email
 * @param {"register"|"forgotPassword"} type
 */
export const sendOtp = async (email, type = "register") => {
  if (!email)
    return { success: false, message: "Email is required." };

  const otpType = normalizeType(type);

  try {
    const response = await fetch(`${API_URL}/send-otp`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: email.trim(),
        type: otpType, // 🔥 FIXED
      }),
    });

    const data = await response.json();

    return response.ok
      ? { success: true, message: data.message || "OTP sent successfully." }
      : { success: false, message: data.message || "Failed to send OTP." };

  } catch (error) {
    console.error("Send OTP error:", error);
    return { success: false, message: "Server error. Could not send OTP." };
  }
};

/**
 * ======================
 * VERIFY OTP
 * ======================
 * @param {string} email
 * @param {string} otp
 * @param {"register"|"forgotPassword"} type
 */
export const verifyOtp = async (email, otp, type = "register") => {
  if (!email || !otp)
    return { success: false, message: "Email and OTP are required." };

  const otpType = normalizeType(type);

  try {
    const response = await fetch(`${API_URL}/verify-otp`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: email.trim(),
        otp: otp.trim(),
        type: otpType, // 🔥 FIXED
      }),
    });

    const data = await response.json();

    return response.ok
      ? { success: true, message: data.message || "OTP verified successfully." }
      : { success: false, message: data.message || "Invalid or expired OTP." };

  } catch (error) {
    console.error("Verify OTP error:", error);
    return { success: false, message: "Server error. Could not verify OTP." };
  }
};

/**
 * ======================
 * REGISTER USER
 * ======================
 */
export const registerUser = async (formData) => {
  const { name, email, password, role, company, phoneNumber, countryCode, certificationPhoto, panNumber } = formData;

  if (!name || !email || !password || !role)
    return { success: false, message: "All fields are required." };

  try {
    const dataToSend = new FormData();
    dataToSend.append("name", name.trim());
    dataToSend.append("email", email.trim());
    dataToSend.append("password", password);
    dataToSend.append("role", role);
    dataToSend.append("company", company?.trim() || "");
    dataToSend.append("phoneNumber", phoneNumber || "");
    dataToSend.append("countryCode", countryCode || "");
    dataToSend.append("panNumber", panNumber || "");

    if (certificationPhoto) {
      dataToSend.append("certificationPhoto", certificationPhoto);
    }

    const response = await fetch(`${API_URL}/register`, {
      method: "POST",
      // Note: When sending FormData, DO NOT set Content-Type header. 
      // The browser will set it automatically with the correct boundary.
      body: dataToSend,
    });

    const data = await response.json();

    if (response.ok && data.token && data.user) {
      localStorage.setItem("token", data.token);
      localStorage.setItem("user", JSON.stringify(data.user));

      return {
        success: true,
        message: data.message || "Registration successful.",
        token: data.token,
        user: data.user,
      };
    }

    return { success: false, message: data.message || "Registration failed." };

  } catch (error) {
    console.error("Registration error:", error);
    return { success: false, message: "Server error. Try again later." };
  }
};

/**
 * ======================
 * LOGIN USER
 * ======================
 */
export const loginUser = async (email, password) => {
  if (!email || !password)
    return { success: false, message: "Email and password required." };

  try {
    const response = await fetch(`${API_URL}/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: email.trim(),
        password,
      }),
    });

    const isJSON = response.headers.get("content-type")?.includes("application/json");
    const data = isJSON ? await response.json() : null;

    if (response.ok && data?.token && data?.user) {
      localStorage.setItem("token", data.token);
      localStorage.setItem("user", JSON.stringify(data.user));

      return {
        success: true,
        message: data.message || "Login successful.",
        token: data.token,
        user: data.user,
      };
    }

    return { success: false, message: data?.message || "Login failed via server error." };
  } catch (error) {
    console.error("Login error:", error);
    return { success: false, message: "Network error or server unavailable." };
  }
};

/**
 * ======================
 * GET PROFILE
 * ======================
 */
export const getProfile = async (token) => {
  if (!token)
    return { success: false, message: "Token missing." };

  try {
    const response = await fetch(`${API_URL}/me`, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
    });

    const isJSON = response.headers.get("content-type")?.includes("application/json");
    const data = isJSON ? await response.json() : null;

    return response.ok
      ? { success: true, user: data?.user }
      : { success: false, message: data?.message || "Failed to fetch profile." };

  } catch (error) {
    console.error("Profile error:", error);
    return { success: false, message: "Server error." };
  }
};

/**
 * ======================
 * UPDATE PROFILE
 * ======================
 */
export const updateProfile = async (token, profileData) => {
  if (!token) return { success: false, message: "Authentication required." };

  try {
    const response = await fetch(`${API_URL}/profile`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(profileData),
    });

    const data = await response.json();

    if (response.ok && data.user) {
      localStorage.setItem("user", JSON.stringify(data.user));
      return { success: true, message: data.message, user: data.user };
    }

    return { success: false, message: data.message || "Update failed." };
  } catch (error) {
    console.error("Update profile error:", error);
    return { success: false, message: "Server communication error." };
  }
};

/**
 * ======================
 * UPDATE PASSWORD
 * ======================
 */
export const updatePassword = async (token, currentPassword, newPassword) => {
  if (!token) return { success: false, message: "Authentication required." };

  try {
    const response = await fetch(`${API_URL}/update-password`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ currentPassword, newPassword }),
    });

    const data = await response.json();
    return response.ok
      ? { success: true, message: data.message }
      : { success: false, message: data.message || "Failed to update password." };
  } catch (error) {
    console.error("Update password error:", error);
    return { success: false, message: "Server communication error." };
  }
};

export const switchMode = async (token, mode) => {
  if (!token || !mode) return { success: false, message: "Authentication and mode are required." };

  try {
    const response = await fetch(`${API_URL}/mode`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ mode }),
    });

    const data = await response.json();
    if (response.ok && data.user) {
      localStorage.setItem("user", JSON.stringify(data.user));
      return { success: true, user: data.user };
    }

    return { success: false, message: data.message || "Mode switch failed." };
  } catch (error) {
    console.error("Switch mode error:", error);
    return { success: false, message: "Server communication error." };
  }
};

/**
 * ======================
 * RESET PASSWORD
 * ======================
 */
export const resetPassword = async (email, password) => {
  if (!email || !password)
    return { success: false, message: "Email and password required." };

  try {
    const response = await fetch(`${API_URL}/reset-password`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: email.trim(),
        password,
      }),
    });

    const data = await response.json();

    return response.ok
      ? { success: true, message: data.message || "Password reset successful." }
      : { success: false, message: data.message || "Reset failed." };

  } catch (error) {
    console.error("Reset password error:", error);
    return { success: false, message: "Server error." };
  }
};

/**
 * ======================
 * LOGOUT
 * ======================
 */
export const logoutUser = () => {
  localStorage.removeItem("token");
  localStorage.removeItem("user");
};
