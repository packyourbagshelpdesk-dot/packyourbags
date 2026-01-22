const express = require("express");
const router = express.Router();
const InventoryItem = require("../models/inventoryItem");
const { getUnusedItems } = require("../services/inventoryAnalysis");

// ---------------- AUTH ----------------
const isLoggedIn = (req, res, next) => {
  if (!req.isAuthenticated()) {
    req.flash("error", "You must be logged in");
    return res.redirect("/login");
  }
  next();
};

// ---------------- INVENTORY INDEX ----------------
router.get("/", isLoggedIn, async (req, res) => {
  const items = await InventoryItem.find({ owner: req.user._id });

  const unusedItems = await getUnusedItems(req.user._id);
  const unusedIds = new Set(unusedItems.map(i => i._id.toString()));

  res.render("inventory/index", { items, unusedIds });
});

// ---------------- CREATE (same as old app.post("/inventory")) ----------------
router.post("/", isLoggedIn, async (req, res) => {
  if (!req.body.name || !req.body.name.trim()) {
    req.flash("error", "Item name cannot be empty");
    return res.redirect("/inventory");
  }

  await InventoryItem.create({
    name: req.body.name.trim(),
    owner: req.user._id
  });

  res.redirect("/inventory");
});

// ---------------- DELETE (same as old app.delete("/inventory/:id")) ----------------
router.delete("/:id", isLoggedIn, async (req, res) => {
  await InventoryItem.findOneAndDelete({
    _id: req.params.id,
    owner: req.user._id   // 🔐 security fix
  });

  res.redirect("/inventory");
});

// ---------------- OPTIONAL API ----------------
router.get("/unused", isLoggedIn, async (req, res) => {
  const unusedItems = await getUnusedItems(req.user._id);
  res.json(unusedItems);
});

module.exports = router;
