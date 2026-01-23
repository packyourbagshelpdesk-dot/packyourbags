const Joi = require("joi");

// Normalize "today" (midnight)
const today = new Date();
today.setHours(0, 0, 0, 0);

module.exports.tripSchema = Joi.object({
  trip: Joi.object({
    tripName: Joi.string()
      .trim()
      .min(3)
      .required()
      .messages({
        "string.empty": "Trip name is required",
        "string.min": "Trip name must be at least 3 characters"
      }),

    tripType: Joi.string()
      .valid("one-time", "weekly", "monthly", "yearly")
      .required()
      .messages({
        "any.only": "Invalid trip type",
        "any.required": "Trip type is required"
      }),

    location: Joi.string()
      .trim()
      .min(2)
      .required()
      .messages({
        "string.empty": "Location is required"
      }),

    // 🌍 Coordinates (must exist & be valid)
    lat: Joi.number()
      .min(-90)
      .max(90)
      .required()
      .messages({
        "number.base": "Latitude must be a number"
      }),

    lng: Joi.number()
      .min(-180)
      .max(180)
      .required()
      .messages({
        "number.base": "Longitude must be a number"
      }),

    // 📅 Dates
    startDate: Joi.date()
      .min(today)
      .required()
      .messages({
        "date.min": "Start date cannot be in the past",
        "any.required": "Start date is required"
      }),

    endDate: Joi.date()
      .min(Joi.ref("startDate"))
      .required()
      .messages({
        "date.min": "End date must be after start date",
        "any.required": "End date is required"
      }),

    // 📦 Items
    items: Joi.alternatives().try(
      Joi.array().items(Joi.string().trim()),
      Joi.string().allow("")
    )
  }).required()
});
