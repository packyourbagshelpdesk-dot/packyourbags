const mongoose = require("mongoose");

const tripSchema = new mongoose.Schema({
  tripName: {
    type: String,
    required: true,
    trim: true
  },

  tripType: {
    type: String,
    enum: ["one-time", "weekly", "monthly", "yearly"],
    required: true
  },

  startDate: {
    type: Date,
    required: true
  },

  endDate: {
    type: Date,
    required: true
  },

  reminderDate: Date,

  location: {
    type: String,
    required: true,
    trim: true
  },

  items: [
    {
      name: {
        type: String,
        required: true,
        trim: true
      },
      packed: {
        type: Boolean,
        default: false
      }
    }
  ],

  // 🔑 USER OWNERSHIP
  owner: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true
  }
});

/* ================= DATE VALIDATION (PRODUCTION SAFE) ================= */
tripSchema.pre("validate", function (next) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  if (this.startDate < today) {
    return next(new Error("Start date cannot be in the past"));
  }

  if (this.endDate < this.startDate) {
    return next(new Error("End date cannot be before start date"));
  }

  next();
});
/* ===================================================================== */

// ✅ Virtual: count of packed items
tripSchema.virtual("packedCount").get(function () {
  return this.items.filter(item => item.packed).length;
});

// ✅ Enable virtuals
tripSchema.set("toJSON", { virtuals: true });
tripSchema.set("toObject", { virtuals: true });

module.exports = mongoose.model("Trip", tripSchema);
