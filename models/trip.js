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

  // 🌍 Coordinates (used by map, weather, future features)
  lat: {
    type: Number,
    required: true,
    min: -90,
    max: 90
  },

  lng: {
    type: Number,
    required: true,
    min: -180,
    max: 180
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

  // 🔑 Ownership
  owner: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true
  }
}, { timestamps: true });

// ✅ Virtual: packed items count
tripSchema.virtual("packedCount").get(function () {
  return this.items.filter(item => item.packed).length;
});

// ✅ Enable virtuals
tripSchema.set("toJSON", { virtuals: true });
tripSchema.set("toObject", { virtuals: true });

module.exports = mongoose.model("Trip", tripSchema);
