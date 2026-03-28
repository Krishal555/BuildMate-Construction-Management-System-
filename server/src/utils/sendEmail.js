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
  projectInvitation: (data) => `
    <div style="font-family: 'Inter', Arial, sans-serif; background-color:#111; color:#eee; padding:40px; border-radius:16px; border: 1px solid #333; max-width: 600px; margin: auto;">
      <div style="text-align: center; margin-bottom: 30px;">
        <div style="background: #FF7A00; width: 50px; height: 50px; border-radius: 12px; display: inline-flex; align-items: center; justify-content: center; font-weight: 900; font-size: 24px; color: white; line-height: 50px;">BM</div>
      </div>
      <h2 style="color:#FF7A00; text-align: center; font-size: 24px; margin-bottom: 10px;">Project Invitation</h2>
      <p style="text-align: center; color: #888; margin-bottom: 30px;">You have been invited to join <strong>"${data.projectTitle}"</strong> as a <strong>${data.role.toUpperCase()}</strong>.</p>
      
      <div style="background: rgba(255,122,0,0.1); border: 1px dashed #FF7A00; padding: 25px; border-radius: 12px; text-align: center; margin-bottom: 30px;">
        <p style="margin: 0 0 10px 0; color: #888; font-size: 12px; text-transform: uppercase; letter-spacing: 2px;">Your Invitation Code</p>
        <p style="font-size: 32px; font-weight: 900; color: #FF7A00; letter-spacing: 5px; margin: 0;">${data.inviteCode}</p>
      </div>

      <p style="color: #666; font-size: 13px; line-height: 1.6; text-align: center;">Enter this code in your BuildMate dashboard to accept the invitation. This code will expire in 7 days.</p>
      
      <div style="border-top: 1px solid #222; margin-top: 40px; padding-top: 20px; text-align: center;">
        <p style="color:#555; font-size: 11px;">&copy; 2026 BuildMate Construction Management. All rights reserved.</p>
      </div>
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
          : type === "projectInvitation"
          ? `Invitation to Project: ${otp.projectTitle || "New Project"}`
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
