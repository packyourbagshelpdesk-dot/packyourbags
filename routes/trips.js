const express = require("express");
const router = express.Router();

const Trip = require("../models/trip");
const InventoryItem = require("../models/inventoryItem");

const wrapAsync = require("../utils/wrapAsync");
const ExpressError = require("../utils/ExpressError");
const { tripSchema } = require("../utils/schema");
const tripTemplates = require("../utils/tripTemplates");

// ---------------- AUTH MIDDLEWARE ----------------
const isLoggedIn = (req, res, next) => {
  if (!req.isAuthenticated()) {
    req.flash("error", "You must be logged in");
    return res.redirect("/login");
  }
  next();
};

const isTripOwner = async (req, res, next) => {
  const { id } = req.params;
  const trip = await Trip.findById(id);

  if (!trip || !trip.owner.equals(req.user._id)) {
    req.flash("error", "You do not have permission");
    return res.redirect("/trips");
  }

  next();
};

// ---------------- VALIDATION ----------------
const validateTrip = (req, res, next) => {
  const { error } = tripSchema.validate(req.body);
  if (error) throw new ExpressError(error.details[0].message, 400);
  next();
};

// ---------------- ROUTES ----------------

// INDEX — user-specific
router.get("/", isLoggedIn, wrapAsync(async (req, res) => {
  const { search, status } = req.query;

  const query = { owner: req.user._id };
  const today = new Date();

  if (search) {
    query.tripName = { $regex: search, $options: "i" };
  }

  let trips = await Trip.find(query);

  if (status === "ongoing") {
    trips = trips.filter(trip =>
      trip.startDate &&
      trip.endDate &&
      new Date(trip.startDate) <= today &&
      new Date(trip.endDate) >= today
    );
  }

  if (status === "future") {
    trips = trips.filter(trip =>
      trip.startDate && new Date(trip.startDate) > today
    );
  }

  if (status === "completed") {
    trips = trips.filter(trip =>
      trip.endDate && new Date(trip.endDate) < today
    );
  }

  res.render("trips/index", {
    trips,
    weather: null,
    query: req.query
  });
}));

// NEW
router.get("/new", isLoggedIn, wrapAsync(async (req, res) => {
  const { template } = req.query;

  let prefillItems = [];
  let tripType = "";

  if (template && tripTemplates[template]) {
    prefillItems = tripTemplates[template].items;
    tripType = tripTemplates[template].tripType;
  }

  const inventory = await InventoryItem.find({ owner: req.user._id });

  res.render("trips/new", {
    inventory,
    prefillItems,
    tripType
  });
}));

// CREATE
router.post("/", isLoggedIn, validateTrip, wrapAsync(async (req, res) => {
  const tripData = req.body.trip;

  /* ================= LOCATION FIX ================= */
  tripData.location = tripData.location?.trim();
  tripData.lat = Number(tripData.lat);
  tripData.lng = Number(tripData.lng);
  /* ================================================= */

  if (tripData.items) {
    tripData.items = Array.isArray(tripData.items)
      ? tripData.items.map(i => ({ name: i, packed: false }))
      : tripData.items.split(",").map(i => ({
          name: i.trim(),
          packed: false
        }));
  }

  tripData.owner = req.user._id;

  await Trip.create(tripData);
  req.flash("success", "Trip created successfully!");
  res.redirect("/trips");
}));

// SHOW
router.get("/:id", isLoggedIn, isTripOwner, wrapAsync(async (req, res) => {
  const trip = await Trip.findById(req.params.id);
  if (!trip) throw new ExpressError("Trip not found", 404);
  res.render("trips/show", { trip });
}));

// TOGGLE PACKED
router.patch(
  "/:tripId/items/:itemId",
  isLoggedIn,
  wrapAsync(async (req, res) => {
    const { tripId, itemId } = req.params;

    const trip = await Trip.findById(tripId);

    if (!trip || !trip.owner.equals(req.user._id)) {
      throw new ExpressError("Unauthorized", 403);
    }

    const item = trip.items.id(itemId);
    if (!item) throw new ExpressError("Item not found", 404);

    item.packed = !item.packed;
    await trip.save();

    res.redirect(`/trips/${tripId}`);
  })
);

// EDIT
router.get("/:id/edit", isLoggedIn, isTripOwner, wrapAsync(async (req, res) => {
  const trip = await Trip.findById(req.params.id);
  if (!trip) throw new ExpressError("Trip not found", 404);
  res.render("trips/edit", { trip });
}));

// UPDATE
router.put("/:id",
  isLoggedIn,
  isTripOwner,
  validateTrip,
  wrapAsync(async (req, res) => {

    const tripData = req.body.trip;

    /* ================= LOCATION FIX ================= */
    tripData.location = tripData.location?.trim();
    tripData.lat = Number(tripData.lat);
    tripData.lng = Number(tripData.lng);
    /* ================================================= */

    if (tripData.items) {
      tripData.items = Array.isArray(tripData.items)
        ? tripData.items.map(i => ({ name: i, packed: false }))
        : tripData.items.split(",").map(i => ({
            name: i.trim(),
            packed: false
          }));
    }

    await Trip.findByIdAndUpdate(req.params.id, tripData);
    req.flash("success", "Trip updated successfully!");
    res.redirect(`/trips/${req.params.id}`);
  })
);

// DELETE
router.delete("/:id",
  isLoggedIn,
  isTripOwner,
  wrapAsync(async (req, res) => {
    await Trip.findByIdAndDelete(req.params.id);
    req.flash("success", "Trip deleted successfully!");
    res.redirect("/trips");
  })
);

// CLONE
router.post("/:id/clone",
  isLoggedIn,
  isTripOwner,
  wrapAsync(async (req, res) => {
    const originalTrip = await Trip.findById(req.params.id);
    if (!originalTrip) throw new ExpressError("Trip not found", 404);

    const clonedTrip = {
      ...originalTrip.toObject(),
      _id: undefined,
      owner: req.user._id,
      tripName: `${originalTrip.tripName} (copy)`
    };

    await Trip.create(clonedTrip);
    req.flash("success", "Trip cloned successfully!");
    res.redirect("/trips");
  })
);

module.exports = router;
