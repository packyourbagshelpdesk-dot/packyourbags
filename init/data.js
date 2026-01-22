const sampleTrips = [
  {
    tripName: "Beach Vacation",
    tripType: "Beach Vacation",
    frequency: "one-time",
    startDate: new Date("2026-02-10"),
    endDate: new Date("2026-02-15"),
    reminderDate: new Date("2026-02-08"),
    items: [
      { name: "Sunscreen", packed: false },
      { name: "Swimwear", packed: false },
      { name: "Slippers", packed: false },
      { name: "Power Bank", packed: false }
    ],
  },
  {
    tripName: "International Business Trip",
    tripType: "International Business Trip",
    frequency: "one-time",
    startDate: new Date("2026-03-01"),
    endDate: new Date("2026-03-05"),
    reminderDate: new Date("2026-02-27"),
    items: [
      { name: "Passport", packed: false },
      { name: "Business Suit", packed: false },
      { name: "Laptop", packed: false },
      { name: "Charger", packed: false }
    ],
  },
  {
    tripName: "Gym Routine",
    tripType: "Gym",
    frequency: "weekly",
    startDate: new Date("2026-01-01"),
    endDate: new Date("2026-12-31"),
    reminderDate: new Date("2026-01-01"),
    items: [
      { name: "Gym Shoes", packed: false },
      { name: "Towel", packed: false },
      { name: "Water Bottle", packed: false }
    ],
  },
  {
    tripName: "Hiking Trip",
    tripType: "Hiking",
    frequency: "one-time",
    startDate: new Date("2026-04-10"),
    endDate: new Date("2026-04-12"),
    reminderDate: new Date("2026-04-08"),
    items: [
      { name: "Trekking Shoes", packed: false },
      { name: "First Aid Kit", packed: false },
      { name: "Backpack", packed: false },
      { name: "Torch", packed: false }
    ],
  }
];

module.exports = { data: sampleTrips };
