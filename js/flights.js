import { getFlights, getAirlines } from "./data.js";

function parseDurationToMinutes(duration) {
  const hours = duration.match(/\d+\s*h/);
  const minutes = duration.match(/\d+\s*m/);

  return (
    (hours ? parseInt(hours[0]) : 0) * 60 + (minutes ? parseInt(minutes[0]) : 0)
  );
}

// ====================
// Get Elements
// ====================

const rangeInput = document.getElementById("price-range");
const rangeBubble = document.getElementById("rangeBubble");
const sortSelector = document.getElementById("sort");
const flightsContainer =
  document.getElementsByClassName("flights-container")[0];
const airlinesSelector = document.querySelector(".Airline-Selector");
const priceRange = document.getElementById("price-range");

// ====================
// Price Range
// ====================

function updateBubble() {
  const value = Number(rangeInput.value);
  const min = Number(rangeInput.min) || 0;
  const max = Number(rangeInput.max) || 100;
  const position = ((value - min) * 100) / (max - min);

  rangeBubble.textContent = `$${value}`;
  rangeBubble.style.left = `${position}%`;
}

// ====================
// Get Search Data
// ====================

const flightSearch = JSON.parse(localStorage.getItem("flight_search"));

if (flightSearch?.to) {
  destination.textContent = flightSearch.to;
}

(async function () {
  const flights = await getFlights();
  const airlines = await getAirlines();

  let allFlights = [];
  let selectedStops = [];

  // ====================
  // Search Flights
  // ====================

  if (flightSearch?.from || flightSearch?.to) {
    allFlights = flights.filter((flight) => {
      const matchFrom =
        !flightSearch.from ||
        flight.from.city.toLowerCase() === flightSearch.from.toLowerCase();

      const matchTo =
        !flightSearch.to ||
        flight.to.city.toLowerCase() === flightSearch.to.toLowerCase();

      return matchFrom && matchTo && (!flightSearch.date || flight.departureDate === flightSearch.date);
    });
  } else {
    allFlights = flights;
  }

  // ====================
  // Airlines Options
  // ====================

  airlines.forEach((airline) => {
    const option = document.createElement("option");

    option.innerHTML = airline.name;
    option.value = airline.id;

    airlinesSelector.appendChild(option);
  });

  // ====================
  // Filter Events
  // ====================

  airlinesSelector.addEventListener("change", applyFilters);

  priceRange.addEventListener("input", applyFilters);

  sortSelector.addEventListener("change", applyFilters);

  document.querySelectorAll(".form-check-input").forEach((stop) => {
    stop.addEventListener("change", () => {
      selectedStops = Array.from(
        document.querySelectorAll(".form-check-input:checked"),
        (checkbox) => checkbox.value,
      );

      applyFilters();
    });
  });

  // ====================
  // Apply Filters
  // ====================

  function applyFilters() {
    let filteredFlights = allFlights.filter((flight) => {
      const matchPrice = flight.price <= Number(priceRange.value);

      const matchAirline =
        airlinesSelector.value === "All" ||
        flight.airlineId == airlinesSelector.value;

      const matchStops =
        selectedStops.length === 0 ||
        selectedStops.includes(String(flight.stops));

      return matchPrice && matchAirline && matchStops;
    });

    // ====================
    // Sorting
    // ====================

    if (sortSelector.value === "cheapest") {
      filteredFlights.sort((a, b) => a.price - b.price);
    }

    if (sortSelector.value === "fastest") {
      filteredFlights.sort(
        (a, b) =>
          parseDurationToMinutes(a.duration) -
          parseDurationToMinutes(b.duration),
      );
    }

    renderFlights(filteredFlights);
  }

  // ====================
  // Render Flights
  // ====================

  function renderFlights(filteredFlights) {
    if (!filteredFlights.length) {
      flightsContainer.innerHTML = `
        <div class="empty-state text-center py-5">
          <img
            src="../images/empty-state.png"
            alt="No flights found"
            class="empty-state-img"
          >

          <h2 class="mt-4">No flights found</h2>

          <p class="text-secondary">
            We couldn't find any flights matching
            your filters.
            Try adjusting your filters and search again.
          </p>
        </div>
      `;

      return;
    }

    flightsContainer.innerHTML = "";

    filteredFlights.forEach((flight) => {
      const airline = airlines.find(
        (airline) => airline.id == flight.airlineId,
      );

      const flightCard = document.createElement("div");
      flightCard.classList.add("flight-card");

      flightCard.innerHTML = `
        <div class="up d-flex align-items-center mt-0">

          <div class="left">

            <div
              class="logo"
              style="background-image: url(${airline.logo});">
            </div>

            <div
              class="d-flex flex-column justify-content-center pt-3 ps-2">

              <p class="Airline-name m-0">
                ${airline.name}
              </p>

              <p class="stops m-0">
                ${flight.stopLabel}
              </p>

            </div>

          </div>

          <div class="price ms-auto">
            <span class="currency">$</span>
            ${flight.price}
          </div>

        </div>

        <div
          class="down d-flex gap-2 justify-content-between align-items-center mt-3">

          <div class="d1">

            <div class="start">
              ${flight.departureTime}
            </div>

            <div class="from">
              ${flight.from.city}
            </div>

          </div>

          <div class="line"></div>

          <div
            class="d2"
            style="text-align: center;">

            <div class="icon">
              ✈️
            </div>

            <div
              class="duration d-flex align-item-center gap-1">

              <span class="material-symbols-outlined">
                schedule
              </span>

              ${flight.duration}

            </div>

          </div>

          <div class="line"></div>

          <div class="d3">

            <div class="end">
              ${flight.arrivalTime}
            </div>

            <div class="to">
              ${flight.to.city}
            </div>

          </div>

          <button
            class="view-details"
            onclick="viewDetails(${flight.id})">
            View Details
          </button>

        </div>
      `;

      flightsContainer.appendChild(flightCard);
    });
  }

  // ====================
  // View Details
  // ====================

  function viewDetails(flightId) {
    window.location.href = `../html/flight-details.html?id=${flightId}`;
  }

  window.viewDetails = viewDetails;
  // ====================
  // Initial
  // ====================

  updateBubble();
  rangeInput.addEventListener("input", updateBubble);
  applyFilters();
})();
