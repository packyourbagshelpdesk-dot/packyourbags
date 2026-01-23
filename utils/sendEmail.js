const axios = require("axios");

// =======================
// BREVO CONFIG
// =======================
const BREVO_API_URL = "https://api.brevo.com/v3/smtp/email";
const BREVO_API_KEY = process.env.BREVO_API_KEY; // REQUIRED

if (!BREVO_API_KEY) {
  console.error("❌ BREVO_API_KEY is missing");
}

// =======================
// CORE EMAIL SENDER
// =======================
const sendEmail = async ({ to, subject, html }) => {
  try {
    const response = await axios.post(
      BREVO_API_URL,
      {
        sender: {
          name: "Pack Your Bags",
          email: "packyourbagshelpdesk@gmail.com" // VERIFIED SENDER
        },
        to: [{ email: to }],
        subject,
        htmlContent: html
      },
      {
        headers: {
          "api-key": BREVO_API_KEY,
          "Content-Type": "application/json"
        },
        timeout: 15000
      }
    );

    console.log("📧 Email sent via Brevo API:", response.data.messageId);
    return true;
  } catch (err) {
    console.error(
      "📛 Email failed (Brevo API):",
      err.response?.data || err.message
    );
    return false;
  }
};

// =======================
// WRAPPERS
// =======================
const sendVerificationEmail = async (email, code) => {
  return sendEmail({
    to: email,
    subject: "Verify your email",
    html: `
      <h2>Email Verification</h2>
      <p>Your verification code:</p>
      <h1>${code}</h1>
      <p>This code expires in 10 minutes.</p>
    `
  });
};

const sendResetPasswordEmail = async (email, link) => {
  return sendEmail({
    to: email,
    subject: "Reset your password",
    html: `
      <h2>Password Reset</h2>
      <p>Click the link below to reset your password:</p>
      <a href="${link}">${link}</a>
      <p>This link expires in 15 minutes.</p>
    `
  });
};

module.exports = {
  sendEmail,
  sendVerificationEmail,
  sendResetPasswordEmail
};
