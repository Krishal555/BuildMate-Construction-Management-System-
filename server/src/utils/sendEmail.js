import nodemailer from "nodemailer";

let transporter;

/**
 * Create or reuse transporter
 */
const createTransporter = () => {
  if (transporter) return transporter;

  transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
      user: process.env.EMAIL_USER, // your Gmail
      pass: process.env.EMAIL_PASS, // app password if 2FA is on
    },
  });

  transporter.verify((err) => {
    if (err) console.error("Nodemailer verify failed:", err);
    else console.log("Transporter verified");
  });

  return transporter;
};

/**
 * Email templates for different OTP types
 */
const templates = {
  register: (otp) => `
    <div style="font-family: Arial, sans-serif; background-color:#1E1E1E; color:#FFFFFF; padding:20px; border-radius:8px;">
      <h2 style="color:#FF7A00;">Welcome to BuildMate!</h2>
      <p>Thank you for registering. Use the OTP below to verify your account:</p>
      <p style="font-size:2rem; font-weight:bold; color:#FF7A00;">${otp}</p>
      <p>This OTP is valid for 5 minutes.</p>
      <p>If you did not register, please ignore this email.</p>
      <p style="color:#FF7A00;">— BuildMate Team</p>
    </div>
  `,
  forgotPassword: (otp) => `
    <div style="font-family: Arial, sans-serif; background-color:#1E1E1E; color:#FFFFFF; padding:20px; border-radius:8px;">
      <h2 style="color:#FF7A00;">BuildMate Password Reset</h2>
      <p>Your OTP for password reset is:</p>
      <p style="font-size:2rem; font-weight:bold; color:#FF7A00;">${otp}</p>
      <p>This OTP is valid for 5 minutes. If you did not request a reset, ignore this email.</p>
      <p style="color:#FF7A00;">— BuildMate Team</p>
    </div>
  `,
};

/**
 * Send OTP email
 * @param {string} to - recipient email
 * @param {"register"|"forgotPassword"} type
 * @param {string|number} otp
 */
export const sendEmail = async (to, type, otp) => {
  try {
    if (!otp) throw new Error("OTP is required");

    // Convert to string if number
    if (typeof otp !== "string") otp = String(otp);

    const t = createTransporter();
    const html = templates[type]?.(otp) || `<p>Your OTP is: ${otp}</p>`;

    await t.sendMail({
      from: `"BuildMate" <${process.env.EMAIL_USER}>`,
      to,
      subject:
        type === "register"
          ? "Verify your BuildMate account"
          : "BuildMate Password Reset",
      html,
    });

    console.log(`Email sent to ${to} (${type})`);
    return true;
  } catch (err) {
    console.error("SendEmail Error:", err.message);
    return false;
  }
};
