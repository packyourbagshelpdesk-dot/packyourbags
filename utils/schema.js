const Joi = require("joi");

module.exports.tripSchema = Joi.object({
  trip: Joi.object({
    tripName: Joi.string()
      .trim()
      .min(3)
      .required()
      .messages({
        "string.empty": "Trip name is required",
        "string.min": "Trip name must be at least 3 characters long"
      }),

    tripType: Joi.string()
      .valid("one-time", "weekly", "monthly", "yearly")
      .required()
      .messages({
        "any.only": "Invalid trip type selected",
        "any.required": "Trip type is required"
      }),

    location: Joi.string()
      .trim()
      .min(2)
      .required()
      .messages({
        "string.empty": "Location is required"
      }),

    startDate: Joi.date()
      .required()
      .messages({
        "date.base": "Start date must be a valid date",
        "any.required": "Start date is required"
      }),

    endDate: Joi.date()
      .greater(Joi.ref("startDate")) // ✅ FIXED HERE
      .required()
      .messages({
        "date.greater": "End date must be after start date",
        "any.required": "End date is required"
      }),

    items: Joi.alternatives().try(
      Joi.array().items(Joi.string().trim()),
      Joi.string().allow("")
    )
  }).required()
});
