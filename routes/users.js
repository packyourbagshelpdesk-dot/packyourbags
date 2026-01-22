const express = require("express");
const router = express.Router();
const passport = require("passport");
const bcrypt = require("bcrypt");
const rateLimit = require("express-rate-limit");
const crypto = require("crypto");

const User = require("../models/user");
const {
  sendVerificationEmail,
  sendResetPasswordEmail
} = require("../utils/sendEmail");

/* =======================
   HELPERS
======================= */

const strongPasswordRegex =
  /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?#&])[A-Za-z\d@$!%*?#&]{8,}$/;

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  message: "Too many login attempts. Try again later."
});

/* =======================
   SIGNUP
======================= */

router.get("/signup", (req, res) => {
  res.render("users/signup");
});

router.post("/signup", async (req, res) => {
  try {
    const { username, email, password } = req.body;

    const baseUsername = username?.trim() || email.split("@")[0];
    const safeUsername = `${baseUsername}_${Date.now().toString().slice(-4)}`;

    if (!emailRegex.test(email)) {
      req.flash("error", "Enter a valid email address");
      return res.redirect("/signup");
    }

    if (!strongPasswordRegex.test(password)) {
      req.flash(
        "error",
        "Password must be 8+ chars with uppercase, lowercase, number & symbol"
      );
      return res.redirect("/signup");
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    const otp = crypto.randomInt(100000, 999999).toString();
    const hashedOtp = crypto.createHash("sha256").update(otp).digest("hex");

    await User.create({
      authProvider: "local",
      username: safeUsername,
      email: email.toLowerCase(),
      password: hashedPassword,
      isVerified: false,
      emailVerificationToken: hashedOtp,
      emailVerificationExpires: Date.now() + 10 * 60 * 1000
    });

    await sendVerificationEmail(email, otp);

    req.flash("success", "Verification code sent to your email");
    res.redirect("/verify-email");

  } catch (err) {
    console.error("❌ SIGNUP ERROR:", err);

    if (err.code === 11000) {
      const field = Object.keys(err.keyPattern)[0];
      req.flash("error", `${field} already registered`);
      return res.redirect("/signup");
    }

    if (err.name === "ValidationError") {
      req.flash("error", err.message);
      return res.redirect("/signup");
    }

    req.flash("error", "Signup failed. Please try again.");
    res.redirect("/signup");
  }
});

/* =======================
   EMAIL VERIFICATION
======================= */

router.get("/verify-email", (req, res) => {
  res.render("users/verify-email");
});

router.post("/verify-email", async (req, res, next) => {
  const hashedCode = crypto
    .createHash("sha256")
    .update(req.body.code)
    .digest("hex");

  const user = await User.findOne({
    emailVerificationToken: hashedCode,
    emailVerificationExpires: { $gt: Date.now() }
  });

  if (!user) {
    req.flash("error", "Invalid or expired verification code");
    return res.redirect("/verify-email");
  }

  user.isVerified = true;
  user.emailVerificationToken = undefined;
  user.emailVerificationExpires = undefined;
  await user.save();

  req.login(user, err => {
    if (err) return next(err);
    req.flash("success", "Email verified successfully!");
    res.redirect("/");
  });
});

/* =======================
   RESEND VERIFICATION
======================= */

router.post("/resend-verification", async (req, res) => {
  const { email } = req.body;

  const user = await User.findOne({
    email: email.toLowerCase(),
    isVerified: false
  });

  if (!user) {
    req.flash("success", "If required, a new code was sent");
    return res.redirect("/verify-email");
  }

  const otp = crypto.randomInt(100000, 999999).toString();
  user.emailVerificationToken = crypto.createHash("sha256").update(otp).digest("hex");
  user.emailVerificationExpires = Date.now() + 10 * 60 * 1000;
  await user.save();

  await sendVerificationEmail(email, otp);

  req.flash("success", "New verification code sent");
  res.redirect("/verify-email");
});

/* =======================
   LOGIN
======================= */

router.get("/login", (req, res) => {
  res.render("users/login");
});

router.post(
  "/login",
  loginLimiter,
  passport.authenticate("local", {
    failureRedirect: "/login",
    failureFlash: "Invalid username/email or password"
  }),
  (req, res) => {
    req.flash("success", "Welcome back!");
    res.redirect("/");
  }
);

/* =======================
   FORGOT PASSWORD
======================= */

router.get("/forgot-password", (req, res) => {
  res.render("users/forgot");
});

router.post("/forgot-password", async (req, res) => {
  const user = await User.findOne({
    email: req.body.email.toLowerCase()
  });

  if (!user) {
    req.flash("success", "If the email exists, a reset link was sent");
    return res.redirect("/forgot-password");
  }

  const token = crypto.randomBytes(32).toString("hex");
  user.resetPasswordToken = crypto.createHash("sha256").update(token).digest("hex");
  user.resetPasswordExpires = Date.now() + 15 * 60 * 1000;
  await user.save();

  const resetLink = `${req.protocol}://${req.get("host")}/reset-password/${token}`;

  await sendResetPasswordEmail(user.email, resetLink);

  req.flash("success", "Password reset link sent");
  res.redirect("/forgot-password");
});

/* =======================
   RESET PASSWORD
======================= */

router.get("/reset-password/:token", async (req, res) => {
  const hashedToken = crypto.createHash("sha256").update(req.params.token).digest("hex");

  const user = await User.findOne({
    resetPasswordToken: hashedToken,
    resetPasswordExpires: { $gt: Date.now() }
  });

  if (!user) {
    req.flash("error", "Invalid or expired reset link");
    return res.redirect("/forgot-password");
  }

  res.render("users/reset", { token: req.params.token });
});

router.post("/reset-password/:token", async (req, res) => {
  if (!strongPasswordRegex.test(req.body.password)) {
    req.flash("error", "Password is not strong enough");
    return res.redirect("back");
  }

  const hashedToken = crypto.createHash("sha256").update(req.params.token).digest("hex");

  const user = await User.findOne({
    resetPasswordToken: hashedToken,
    resetPasswordExpires: { $gt: Date.now() }
  });

  if (!user) {
    req.flash("error", "Invalid or expired reset link");
    return res.redirect("/forgot-password");
  }

  user.password = await bcrypt.hash(req.body.password, 12);
  user.resetPasswordToken = undefined;
  user.resetPasswordExpires = undefined;
  await user.save();

  req.flash("success", "Password updated. Please login.");
  res.redirect("/login");
});

/* =======================
   GOOGLE AUTH
======================= */

router.get(
  "/auth/google",
  passport.authenticate("google", { scope: ["profile", "email"] })
);

router.get(
  "/auth/google/callback",
  passport.authenticate("google", {
    failureRedirect: "/login",
    failureFlash: true
  }),
  (req, res) => {
    req.flash("success", "Logged in with Google!");
    res.redirect("/");
  }
);

/* =======================
   LOGOUT
======================= */

router.get("/logout", (req, res, next) => {
  req.logout(err => {
    if (err) return next(err);
    req.flash("success", "Logged out successfully");
    res.redirect("/");
  });
});

module.exports = router;
