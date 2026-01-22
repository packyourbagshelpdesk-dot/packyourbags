const express = require("express");
const router = express.Router();
const bcrypt = require("bcrypt");

const User = require("../models/user");
const Trip = require("../models/trip");

// 🔐 AUTH MIDDLEWARE
const isLoggedIn = (req, res, next) => {
  if (!req.isAuthenticated()) {
    req.flash("error", "You must be logged in");
    return res.redirect("/login");
  }
  next();
};

// 🔐 Strong password regex
const strongPasswordRegex =
  /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?#&])[A-Za-z\d@$!%*?#&]{8,}$/;

// ---------------- PROFILE SHOW ----------------
router.get("/", isLoggedIn, async (req, res) => {
  const trips = await Trip.find({ owner: req.user._id });

  res.render("profile/show", {
    user: req.user,
    trips
  });
});

// ---------------- PROFILE EDIT ----------------
router.get("/edit", isLoggedIn, async (req, res) => {
  res.render("profile/edit", { user: req.user });
});

// ---------------- PROFILE UPDATE ----------------
router.put("/", isLoggedIn, async (req, res) => {
  const { displayName, avatar } = req.body;

  await User.findByIdAndUpdate(req.user._id, {
    displayName,
    avatar
  });

  req.flash("success", "Profile updated");
  res.redirect("/profile");
});

// =================================================
// 🔐 ACCOUNT SECURITY
// =================================================

// ---------------- SECURITY PAGE ----------------
router.get("/security", isLoggedIn, (req, res) => {
  res.render("profile/security", {
    user: req.user
  });
});

// ---------------- CHANGE PASSWORD (LOCAL ONLY) ----------------
router.post("/security/password", isLoggedIn, async (req, res) => {
  try {
    // ❌ Google users cannot change password here
    if (req.user.authProvider !== "local") {
      req.flash("error", "Password change is not available for Google accounts");
      return res.redirect("/profile/security");
    }

    const { currentPassword, newPassword, confirmPassword } = req.body;

    if (!currentPassword || !newPassword || !confirmPassword) {
      req.flash("error", "All fields are required");
      return res.redirect("/profile/security");
    }

    if (newPassword !== confirmPassword) {
      req.flash("error", "New passwords do not match");
      return res.redirect("/profile/security");
    }

    if (!strongPasswordRegex.test(newPassword)) {
      req.flash(
        "error",
        "Password must be 8+ chars with uppercase, lowercase, number & special character"
      );
      return res.redirect("/profile/security");
    }

    const user = await User.findById(req.user._id);

    const isMatch = await bcrypt.compare(
      currentPassword,
      user.password
    );

    if (!isMatch) {
      req.flash("error", "Current password is incorrect");
      return res.redirect("/profile/security");
    }

    const hashedPassword = await bcrypt.hash(newPassword, 12);

    user.password = hashedPassword;
    await user.save();

    req.flash("success", "Password updated successfully");
    res.redirect("/profile/security");

  } catch (err) {
    console.error(err);
    req.flash("error", "Unable to update password");
    res.redirect("/profile/security");
  }
});

module.exports = router;
