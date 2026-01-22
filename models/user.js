const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    // 🔐 AUTH TYPE
    authProvider: {
      type: String,
      enum: ["local", "google"],
      default: "local",
      required: true
    },

    // 🔑 GOOGLE ID
    googleId: {
      type: String,
      sparse: true
    },

    // 👤 USERNAME (LOCAL)
    username: {
      type: String,
      sparse: true,
      minlength: 3,
      trim: true
    },

    // 📧 EMAIL
    email: {
      type: String,
      required: true,
      lowercase: true,
      trim: true
    },

    // 🔒 PASSWORD (LOCAL ONLY)
    password: {
      type: String,
      required: function () {
        return this.authProvider === "local";
      }
    },

    // ✅ EMAIL VERIFICATION
    isVerified: {
      type: Boolean,
      default: function () {
        return this.authProvider === "google";
      }
    },

    emailVerificationToken: String,
    emailVerificationExpires: Date,

    // 🔑 PASSWORD RESET
    resetPasswordToken: String,
    resetPasswordExpires: Date,

    // 🧑 PROFILE
    displayName: {
      type: String,
      trim: true,
      default: ""
    },

    avatar: {
      type: String,
      default: "avatar1"
    }
  },
  { timestamps: true }
);

// ✅ SINGLE SOURCE OF INDEXES (IMPORTANT)
userSchema.index({ email: 1 }, { unique: true });
userSchema.index({ username: 1 }, { unique: true, sparse: true });
userSchema.index({ googleId: 1 }, { unique: true, sparse: true });
userSchema.index({ emailVerificationToken: 1 });
userSchema.index({ resetPasswordToken: 1 });

module.exports = mongoose.model("User", userSchema);
