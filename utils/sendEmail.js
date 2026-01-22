const nodemailer = require("nodemailer");

// ⚠️ SMTP WILL FAIL ON RENDER (EXPECTED)
// We handle this safely without blocking requests
const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS
  },
  connectionTimeout: 5000, // ⏱️ prevent hanging
  greetingTimeout: 5000,
  socketTimeout: 5000
});

// ✅ CORE SENDER (NON-BLOCKING)
const sendEmail = async ({ to, subject, html }) => {
  try {
    const info = await transporter.sendMail({
      from: `"Pack Your Bags" <${process.env.EMAIL_USER}>`,
      to,
      subject,
      html
    });

    console.log("📧 Email queued:", info.messageId);
  } catch (err) {
    // 🔥 DO NOT throw — NEVER block routes
    console.error("📛 Email failed (safe):", err.code || err.message);
  }
};

// ✅ WRAPPERS (SAFE)
const sendVerificationEmail = (email, code) => {
  sendEmail({
    to: email,
    subject: "Verify your email",
    html: `
      <h2>Email Verification</h2>
      <h1>${code}</h1>
      <p>Expires in 10 minutes</p>
    `
  });
};

const sendResetPasswordEmail = (email, link) => {
  sendEmail({
    to: email,
    subject: "Reset your password",
    html: `
      <h2>Password Reset</h2>
      <a href="${link}">Reset Password</a>
      <p>Link expires in 15 minutes</p>
    `
  });
};

module.exports = {
  sendEmail,
  sendVerificationEmail,
  sendResetPasswordEmail
};
