const input = document.getElementById("tripSearch");
const resultsBox = document.getElementById("searchResults");

let controller;

input.addEventListener("input", async () => {
  const query = input.value.trim();

  resultsBox.innerHTML = "";

  if (query.length < 2) return;

  // cancel previous request
  if (controller) controller.abort();
  controller = new AbortController();

  const res = await fetch(`/trips/search?q=${query}`, {
    signal: controller.signal
  });

  const trips = await res.json();

  trips.forEach(trip => {
    const li = document.createElement("li");
    li.className = "list-group-item list-group-item-action";
    li.textContent = trip.tripName;

    li.onclick = () => {
      window.location.href = `/trips/${trip._id}`;
    };

    resultsBox.appendChild(li);
  });
});

// hide dropdown when clicking outside
document.addEventListener("click", e => {
  if (!input.contains(e.target)) {
    resultsBox.innerHTML = "";
  }
});
