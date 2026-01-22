const mongoose = require("mongoose");

const tripSchema = new mongoose.Schema({
  tripName: {
    type: String,
    required: true
  },
  tripType: String,
  frequency: {
    type: String,
    enum: ["one-time", "weekly", "monthly", "yearly"]
  },
  startDate: Date,
  endDate: Date,
  reminderDate: Date,

  location: {
    type: String
  },

  items: [
    {
      name: {
        type: String,
        required: true
      },
      packed: {
        type: Boolean,
        default: false
      }
    }
  ],

  // 🔑 USER OWNERSHIP (MANDATORY)
  owner: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true
  }
});

// ✅ Virtual: count of packed items
tripSchema.virtual("packedCount").get(function () {
  return this.items.filter(item => item.packed).length;
});

// ✅ Enable virtuals
tripSchema.set("toJSON", { virtuals: true });
tripSchema.set("toObject", { virtuals: true });

module.exports = mongoose.model("Trip", tripSchema);
