import { getFlights, getAirlines } from "./data.js";

function parseDurationToMinutes(duration = "") {
  const hours = duration.match(/\d+\s*h/i);
  const minutes = duration.match(/\d+\s*m/i);
  return (hours ? parseInt(hours[0], 10) : 0) * 60 +
    (minutes ? parseInt(minutes[0], 10) : 0);
}

const flightsContainer = document.querySelector(".flights-container");
const sortSelectors = [...document.querySelectorAll("#sort, .mobile-sort")];
const airlineSelectors = [...document.querySelectorAll(".Airline-Selector, #Airline-Selector")];
const priceRanges = [...document.querySelectorAll("#price-range")];
const rangeBubbles = [...document.querySelectorAll("#rangeBubble")];
const destinationElement = document.getElementById("destination");
const flightSearch = (() => {
  try { return JSON.parse(localStorage.getItem("flight_search") || "null"); }
  catch { return null; }
})();

const normalize = value => String(value || "").trim().toLocaleLowerCase();

function showMessage(message) {
  if (flightsContainer) {
    flightsContainer.innerHTML = `<div class="empty-state text-center py-5"><h2>${message}</h2></div>`;
  }
}

function updatePriceControls(maxPrice, currency) {
  const max = Math.max(1, Math.ceil(maxPrice));
  priceRanges.forEach(input => {
    input.min = "0";
    input.max = String(max);
    input.step = String(Math.max(1, Math.ceil(max / 100)));
    input.value = String(max);
  });
  rangeBubbles.forEach(bubble => {
    bubble.textContent = `${currency} ${max.toLocaleString()}`;
  });
  document.querySelectorAll(".range-container").forEach(container => {
    const labels = container.parentElement?.querySelectorAll(".text-secondary span");
    if (labels?.length >= 2) {
      labels[0].textContent = `${currency} 0`;
      labels[1].textContent = `${currency} ${max.toLocaleString()}`;
    }
  });
}

function updatePriceBubbles(currency) {
  priceRanges.forEach((input, index) => {
    const bubble = rangeBubbles[index] || rangeBubbles[0];
    if (!bubble) return;
    bubble.textContent = `${currency} ${Number(input.value).toLocaleString()}`;
  });
}

function renderFlights(items, airlines) {
  if (!items.length) {
    showMessage("No flights found. Try another route, date, or price range.");
    return;
  }

  flightsContainer.innerHTML = "";
  items.forEach(flight => {
    const airline = airlines.find(item => Number(item.id) === Number(flight.airlineId)) || flight.airline || {};
    const card = document.createElement("article");
    card.className = "flight-card";
    const currency = flight.currency || "USD";
    card.innerHTML = `
      <div class="up d-flex align-items-center mt-0">
        <div class="left">
          <div class="logo" style="background-image:url('${airline.logo || ""}')"></div>
          <div class="d-flex flex-column justify-content-center pt-3 ps-2">
            <p class="Airline-name m-0">${airline.name || "Airline"}</p>
            <p class="stops m-0">${flight.stopLabel || "Stops not specified"}</p>
          </div>
        </div>
        <div class="price ms-auto"><span class="currency">${currency}</span> ${Number(flight.price).toLocaleString()}</div>
      </div>
      <div class="down d-flex gap-2 justify-content-between align-items-center mt-3">
        <div class="d1"><div class="start">${flight.departureTime || "--:--"}</div><div class="from">${flight.from.city || ""}</div></div>
        <div class="line"></div>
        <div class="d2" style="text-align:center"><div class="icon">✈️</div>
          <div class="duration d-flex align-item-center gap-1"><span class="material-symbols-outlined">schedule</span>${flight.duration || ""}</div>
        </div>
        <div class="line"></div>
        <div class="d3"><div class="end">${flight.arrivalTime || "--:--"}</div><div class="to">${flight.to.city || ""}</div></div>
        <button class="view-details" type="button" data-flight-id="${flight.id}">View Details</button>
      </div>`;
    card.querySelector(".view-details").addEventListener("click", () => {
      location.href = `../html/flight-details.html?id=${encodeURIComponent(flight.id)}`;
    });
    flightsContainer.appendChild(card);
  });
}

(async function initFlightsPage() {
  if (!flightsContainer) return;
  if (flightSearch?.to && destinationElement) destinationElement.textContent = flightSearch.to;

  try {
    const [flights, airlines] = await Promise.all([getFlights(), getAirlines()]);
    const currency = flights[0]?.currency || "USD";
    const maxPrice = flights.reduce((max, flight) => Math.max(max, Number(flight.price) || 0), 0);
    updatePriceControls(maxPrice, currency);

    airlineSelectors.forEach(select => {
      const selected = select.value;
      select.innerHTML = '<option value="All">All</option>';
      airlines.forEach(airline => {
        const option = document.createElement("option");
        option.value = airline.id;
        option.textContent = airline.name;
        select.appendChild(option);
      });
      select.value = selected || "All";
    });

    let routeFlights = flights;
    if (flightSearch?.from || flightSearch?.to || flightSearch?.date) {
      routeFlights = flights.filter(flight => {
        const fromMatches = !flightSearch.from || normalize(flight.from.city) === normalize(flightSearch.from);
        const toMatches = !flightSearch.to || normalize(flight.to.city) === normalize(flightSearch.to);
        const dateMatches = !flightSearch.date || flight.departureDate === flightSearch.date;
        return fromMatches && toMatches && dateMatches;
      });
    }

    const stopCheckboxes = [...document.querySelectorAll(".form-check-input")];
    function applyFilters() {
      const selectedStops = stopCheckboxes.filter(item => item.checked).map(item => item.value);
      const maxAllowedPrice = priceRanges.length
        ? Math.max(...priceRanges.map(item => Number(item.value)))
        : Number.POSITIVE_INFINITY;
      const selectedAirline = airlineSelectors.find(item => item.value !== "All")?.value || "All";
      const selectedSort = sortSelectors.find(item => item.value && item.value !== "all" && !item.value.startsWith("Sort"))?.value || "all";

      const filtered = routeFlights.filter(flight => {
        const priceMatches = Number(flight.price) <= maxAllowedPrice;
        const airlineMatches = selectedAirline === "All" || Number(flight.airlineId) === Number(selectedAirline);
        const stopMatches = !selectedStops.length || selectedStops.includes(String(flight.stops));
        return priceMatches && airlineMatches && stopMatches;
      });

      if (selectedSort === "cheapest" || selectedSort === "2") filtered.sort((a,b) => a.price - b.price);
      if (selectedSort === "fastest" || selectedSort === "1") filtered.sort((a,b) => parseDurationToMinutes(a.duration) - parseDurationToMinutes(b.duration));
      renderFlights(filtered, airlines);
    }

    priceRanges.forEach(input => input.addEventListener("input", () => {
      priceRanges.forEach(other => { if (other !== input) other.value = input.value; });
      updatePriceBubbles(currency);
      applyFilters();
    }));
    airlineSelectors.forEach(select => select.addEventListener("change", () => {
      airlineSelectors.forEach(other => { if (other !== select) other.value = select.value; });
      applyFilters();
    }));
    sortSelectors.forEach(select => select.addEventListener("change", () => {
      sortSelectors.forEach(other => { if (other !== select) other.value = select.value; });
      applyFilters();
    }));
    stopCheckboxes.forEach(input => input.addEventListener("change", applyFilters));

    updatePriceBubbles(currency);
    applyFilters();
  } catch (error) {
    console.error("Could not load flights:", error);
    showMessage(error.message || "Could not load flights. Please try again.");
  }
})();
