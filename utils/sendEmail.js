const nodemailer = require("nodemailer");

// =======================
// SMTP TRANSPORTER
// =======================
const transporter = nodemailer.createTransport({
  host: process.env.EMAIL_HOST,          // smtp.gmail.com
  port: Number(process.env.EMAIL_PORT),  // 587
  secure: false,                         // TLS
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS         // Gmail App Password
  },
  connectionTimeout: 10000,
  greetingTimeout: 10000,
  socketTimeout: 10000
});

// =======================
// VERIFY SMTP (ON BOOT)
// =======================
transporter.verify((err) => {
  if (err) {
    console.error("❌ SMTP NOT READY:", err.message);
  } else {
    console.log("✅ SMTP READY");
  }
});

// =======================
// CORE EMAIL SENDER
// =======================
const sendEmail = async ({ to, subject, html }) => {
  try {
    const info = await transporter.sendMail({
      from: process.env.EMAIL_FROM,
      to,
      subject,
      html
    });

    console.log("📧 Email sent:", info.messageId);
    return true;
  } catch (err) {
    console.error("📛 Email failed:", err.message);
    return false; // never throw in prod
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
      <a href="${link}">Reset Password</a>
      <p>This link expires in 15 minutes.</p>
    `
  });
};

module.exports = {
  sendEmail,
  sendVerificationEmail,
  sendResetPasswordEmail
};
