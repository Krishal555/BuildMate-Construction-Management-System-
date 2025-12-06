// utils/sendEmail.js
import nodemailer from "nodemailer";

let transporter; // reuse transporter across calls

const createTransporter = () => {
  if (transporter) return transporter;

  transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS, // must be an app password or working SMTP password
    },
  });

  // optional verify to log an error early
  transporter.verify((err, success) => {
    if (err) {
      console.error("Nodemailer verify failed:", err?.message ?? err);
    } else {
      console.log("Nodemailer transporter verified");
    }
  });

  return transporter;
};

/**
 * Send email safely without throwing errors
 * @param {string} to - recipient email
 * @param {string} subject - email subject
 * @param {string} text - email body
 * @returns {boolean} - true if sent successfully, false otherwise
 */
export const sendEmail = async (to, subject, text) => {
  try {
    const t = createTransporter();

    await t.sendMail({
      from: `"BuildMate" <${process.env.EMAIL_USER}>`,
      to,
      subject,
      text,
    });

    console.log("Email sent to:", to);
    return true;
  } catch (error) {
    console.error("Email Error:", error?.message ?? error);
    // Handle gracefully and return false
    return false;
  }
};
