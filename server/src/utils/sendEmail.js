import nodemailer from "nodemailer";

let transporter;

const createTransporter = () => {
  if (transporter) return transporter;

  transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS,
    },
  });

  transporter.verify((err) => {
    if (err) console.error("Nodemailer verify failed:", err);
    else console.log("Transporter verified");
  });

  return transporter;
};

// Dark Orange Construction-Themed Email Templates
const templates = {
  forgotPassword: (otp) => `
    <div style="font-family: Arial, sans-serif; background-color: #1E1E1E; color: #FFFFFF; padding: 20px; border-radius: 8px;">
      <h2 style="color:#FF7A00; margin-bottom: 10px;">BuildMate Password Reset</h2>
      <p style="font-size: 1rem; color:#FFF;">You requested to reset your password. Use the OTP below:</p>
      <p style="font-size: 2rem; font-weight: bold; color:#FF7A00; margin: 15px 0;">${otp}</p>
      <p style="font-size: 0.95rem; color:#CCCCCC;">This OTP is valid for 5 minutes. If you did not request a password reset, please ignore this email.</p>
      <hr style="border:none; border-top:1px solid #333; margin:20px 0;" />
      <p style="font-size: 0.85rem; color:#FF7A00;">BuildMate Team</p>
    </div>
  `,
  registration: (otp) => `
    <div style="font-family: Arial, sans-serif; background-color: #1E1E1E; color: #FFFFFF; padding: 20px; border-radius: 8px;">
      <h2 style="color:#FF7A00; margin-bottom: 10px;">Welcome to BuildMate!</h2>
      <p style="font-size: 1rem; color:#FFF;">Thank you for registering. Verify your account using this OTP:</p>
      <p style="font-size: 2rem; font-weight: bold; color:#FF7A00; margin: 15px 0;">${otp}</p>
      <p style="font-size: 0.95rem; color:#CCCCCC;">Enter this OTP in the app to activate your account. We are excited to have you onboard!</p>
      <hr style="border:none; border-top:1px solid #333; margin:20px 0;" />
      <p style="font-size: 0.85rem; color:#FF7A00;">BuildMate Team</p>
    </div>
  `,
};

export const sendEmail = async (to, type, data) => {
  try {
    const t = createTransporter();
    const html = templates[type]?.(data.otp) || data.message || "";

    await t.sendMail({
      from: `"BuildMate" <${process.env.EMAIL_USER}>`,
      to,
      subject: data.subject || "BuildMate Notification",
      html,
    });

    console.log(`Email sent to: ${to} (${type})`);
    return true;
  } catch (err) {
    console.error("Email Error:", err);
    return false;
  }
};
