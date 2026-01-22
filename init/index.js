const mongoose = require("mongoose");
const initData = require("./data");
const Trip = require("../models/trip");

// Local DB only (Phase 1)
const DB_URL = "mongodb://127.0.0.1:27017/packyourbags";

main()
  .then(() => {
    console.log("Connected to Pack Your Bags DB");
  })
  .catch((err) => console.log(err));

async function main() {
  await mongoose.connect(DB_URL);
}

// Trip templates
const tripTemplates = [
  "Beach Vacation",
  "Hiking",
  "Gym",
  "Work",
  "Domestic Business Trip",
  "International Business Trip",
  "Shopping",
  "Swimming",
];

const initDB = async () => {
  // Remove old trips
  await Trip.deleteMany({});

  // IMPORTANT FIX: initData.data (NOT initData)
  const trips = initData.data.map((trip) => ({
    ...trip,
    title: tripTemplates[Math.floor(Math.random() * tripTemplates.length)],
  }));

  await Trip.insertMany(trips);
  console.log("Pack Your Bags DB initialized");

  mongoose.connection.close();
};

initDB();
