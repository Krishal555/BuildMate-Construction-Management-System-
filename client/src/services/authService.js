import api from "./apiClient.js";

const normalizeType = (type) => {
  if (type === "forgotPassword") return "forgotPassword";
  return "register";
};

export const sendOtp = async (email, type = "register") => {
  if (!email)
    return { success: false, message: "Email is required." };

  const result = await api.post("auth/send-otp", {
    email: email.trim(),
    type: normalizeType(type),
  });
  return result.success
    ? { success: true, message: result.message || "OTP sent successfully." }
    : { success: false, message: result.message || "Failed to send OTP." };
};

export const verifyOtp = async (email, otp, type = "register") => {
  if (!email || !otp)
    return { success: false, message: "Email and OTP are required." };

  const result = await api.post("auth/verify-otp", {
    email: email.trim(),
    otp: otp.trim(),
    type: normalizeType(type),
  });
  return result.success
    ? { success: true, message: result.message || "OTP verified successfully." }
    : { success: false, message: result.message || "Invalid or expired OTP." };
};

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

    const result = await api.post("auth/register", dataToSend, true);

    if (result.success && result.token && result.user) {
      localStorage.setItem("token", result.token);
      localStorage.setItem("user", JSON.stringify(result.user));
      return {
        success: true,
        message: result.message || "Registration successful.",
        token: result.token,
        user: result.user,
      };
    }

    return { success: false, message: result.message || "Registration failed." };
  } catch (error) {
    console.error("Registration error:", error);
    return { success: false, message: "Server error. Try again later." };
  }
};

export const loginUser = async (email, password) => {
  if (!email || !password)
    return { success: false, message: "Email and password required." };

  const result = await api.post("auth/login", { email: email.trim(), password });

  if (result.success && result.token && result.user) {
    localStorage.setItem("token", result.token);
    localStorage.setItem("user", JSON.stringify(result.user));
    return {
      success: true,
      message: result.message || "Login successful.",
      token: result.token,
      user: result.user,
    };
  }

  return { success: false, message: result.message || "Login failed via server error." };
};

export const getProfile = async (token) => {
  const result = await api.get("auth/me");
  return result.success
    ? { success: true, user: result.user }
    : { success: false, message: result.message || "Failed to fetch profile." };
};

export const updateProfile = async (token, profileData) => {
  const result = await api.put("auth/profile", profileData);

  if (result.success && result.user) {
    localStorage.setItem("user", JSON.stringify(result.user));
    return { success: true, message: result.message, user: result.user };
  }

  return { success: false, message: result.message || "Update failed." };
};

export const updatePassword = async (token, currentPassword, newPassword) => {
  const result = await api.put("auth/update-password", { currentPassword, newPassword });
  return result.success
    ? { success: true, message: result.message }
    : { success: false, message: result.message || "Failed to update password." };
};

export const switchMode = async (token, mode) => {
  if (!mode) return { success: false, message: "Mode is required." };

  const result = await api.put("auth/mode", { mode });

  if (result.success && result.user) {
    localStorage.setItem("user", JSON.stringify(result.user));
    return { success: true, user: result.user };
  }

  return { success: false, message: result.message || "Mode switch failed." };
};

export const resetPassword = async (email, password) => {
  if (!email || !password)
    return { success: false, message: "Email and password required." };

  const result = await api.post("auth/reset-password", { email: email.trim(), password });
  return result.success
    ? { success: true, message: result.message || "Password reset successful." }
    : { success: false, message: result.message || "Reset failed." };
};

export const logoutUser = () => {
  localStorage.removeItem("token");
  localStorage.removeItem("user");
};
