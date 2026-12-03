import { getOffers, getFlights, getAirlines } from "./data.js";

const flightsContainer = document.querySelector(".flights-container");
const offerId = new URLSearchParams(location.search).get("id");

(async function loadOfferFlights() {
  try {
    const [offers, allFlights, airlines] = await Promise.all([getOffers(), getFlights(), getAirlines()]);
    const offer = offers.find(item => Number(item.id) === Number(offerId));
    if (!offer) throw new Error("Offer not found.");
    const flights = allFlights.filter(flight => offer.flightIds.includes(Number(flight.id)));
    if (!flights.length) {
      flightsContainer.innerHTML = "<p>No flights are currently linked to this offer.</p>";
      return;
    }
    for (const flight of flights) {
      const airline = airlines.find(item => Number(item.id) === Number(flight.airlineId)) || flight.airline;
      const card = document.createElement("div");
      card.className = "flight-card";
      card.innerHTML = `
        <div class="offer-head d-flex justify-space-between">
          <div class="destination-tag">${offer.title}</div><span class="off">${offer.discountPercent}% OFF</span>
        </div>
        <div class="up d-flex align-items-center mt-0">
          <div class="left"><img src="${airline?.logo || ""}" width="60" alt="">
            <div class="d-flex flex-column justify-content-center pt-3 ps-2">
              <p class="Airline-name m-0">${airline?.name || ""}</p><p class="stops m-0">${flight.stopLabel}</p>
            </div>
          </div>
          <div class="price ms-auto"><span class="currency">$</span>${flight.price}</div>
        </div>
        <div class="down d-flex gap-2 justify-content-between align-items-center mt-3">
          <div class="d1"><div class="start">${flight.departureTime}</div><div class="from">${flight.from.city}</div></div>
          <div class="line"></div>
          <div class="d2" style="text-align:center"><div class="icon">✈️</div><div class="duration">${flight.duration}</div></div>
          <div class="line"></div>
          <div class="d3"><div class="end">${flight.arrivalTime}</div><div class="to">${flight.to.city}</div></div>
          <button class="view-details">View Details</button>
        </div>`;
      card.querySelector(".view-details").addEventListener("click", () => {
        location.href = `../html/flight-details.html?id=${flight.id}`;
      });
      flightsContainer.appendChild(card);
    }
  } catch (error) {
    flightsContainer.innerHTML = `<p class="text-danger">${error.message}</p>`;
  }
})();
