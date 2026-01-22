const Trip = require("../models/trip");
const InventoryItem = require("../models/inventoryItem");

async function getUnusedItems() {
  // 1. Get all inventory items
  const inventory = await InventoryItem.find();

  // 2. Get items used in any trip
  const trips = await Trip.find();
  const usedItemNames = new Set();

  trips.forEach(trip => {
    trip.items.forEach(item => {
      usedItemNames.add(item.name.toLowerCase());
    });
  });

  // 3. Filter unused inventory items
  const unusedItems = inventory.filter(item =>
    !usedItemNames.has(item.name.toLowerCase())
  );

  return unusedItems;
}

module.exports = { getUnusedItems };
