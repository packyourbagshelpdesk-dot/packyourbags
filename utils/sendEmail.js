const nodemailer = require("nodemailer");

const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS
  }
});

// ✅ CORE SENDER
const sendEmail = async ({ to, subject, html }) => {
  const info = await transporter.sendMail({
    from: `"Pack Your Bags" <${process.env.EMAIL_USER}>`,
    to,
    subject,
    html
  });

  console.log("📧 Email sent:", info.messageId);
};

// ✅ WRAPPERS
const sendVerificationEmail = async (email, code) => {
  return sendEmail({
    to: email,
    subject: "Verify your email",
    html: `
      <h2>Email Verification</h2>
      <h1>${code}</h1>
      <p>Expires in 10 minutes</p>
    `
  });
};

const sendResetPasswordEmail = async (email, link) => {
  return sendEmail({
    to: email,
    subject: "Reset your password",
    html: `
      <h2>Password Reset</h2>
      <a href="${link}">Reset Password</a>
      <p>Link expires in 15 minutes</p>
    `
  });
};

// 🔥 THIS WAS MISSING
module.exports = {
  sendEmail,
  sendVerificationEmail,
  sendResetPasswordEmail
};
