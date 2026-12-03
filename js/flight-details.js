import { getFlight } from "./data.js";

const id = new URLSearchParams(location.search).get("id");
const companyName = document.querySelector(".company-name");
const flightDetails = document.querySelector(".flight-detailes");
const bag = document.querySelector(".bag");
const type = document.querySelector(".type");
const fareBreak = document.querySelector(".fare-break");
const importantInfo = document.querySelector(".important-info");
const finalTotal = document.querySelector(".final-total");

(async function loadFlightDetails() {
  try {
    const flight = await getFlight(id);
    const airline = flight.airline || {};
    companyName.innerHTML = `<img src="${airline.logo || ""}" alt="" width="50"><p>${airline.name || ""}</p>`;
    flightDetails.innerHTML = `
      <div class="part-departure"><p>Departure</p><span>${flight.departureTime}</span><p>${flight.from.code}</p><span>Terminal ${flight.terminal_departure || "-"}</span></div>
      <div class="flight-duration"><div class="flight-line"><span class="dot"></span><span class="line"></span><span class="plane">✈</span><span class="line"></span><span class="dot"></span></div><div class="duration">${flight.duration || ""}</div><div class="stops">${flight.stopLabel}</div></div>
      <div class="part-arrival"><p>Arrival</p><span>${flight.arrivalTime}</span><p>${flight.to.code}</p><span>Terminal ${flight.terminal_arrival || "-"}</span></div>`;
    bag.innerHTML = `<p>Baggage Information</p>
      <div class="carry-on"><p>Carry-on</p><span>${flight.baggage.carryOn}</span></div>
      <div class="checked-bag"><p>Checked Bag</p><span>${flight.baggage.checkedBag}</span></div>
      <div class="extra-bag"><p>Extra Bag</p><span>${flight.baggage.extraBag}</span></div>`;
    type.innerHTML = flight.amenities.map(item => `<div class="one"><i class="${item.icon || "fa-solid fa-check"}"></i><p>${item.name || item}</p></div>`).join("");
    fareBreak.innerHTML = `<p>Fare Breakdown</p>
      <div class="baseFare"><p>Base Fare</p><span>${flight.fare.baseFare}</span></div>
      <div class="taxes"><p>Taxes & Fees</p><p>${flight.fare.taxes}</p></div><div class="linetwo"></div>
      <div class="totalprice"><p>Total Price</p><span>${flight.fare.total}</span></div>`;
    importantInfo.innerHTML = `<p>Important Information</p>
      <div class="step-one"><p>Cancellation Policy</p><span>${flight.cancellationPolicy}</span></div>
      <div class="step-one"><p>Check-in</p><span>${flight.checkIn}</span></div>
      <div class="step-one"><p>Travel Requirements</p><span>${flight.travelRequirements}</span></div>`;
    finalTotal.innerHTML = `<div class="total"><p>Total Price</p><span>${flight.fare.total}</span></div>
      <div class="continue-booking"><button><a href="../html/payment.html?id=${flight.id}">Continue to Booking</a><i class="fa-solid fa-arrow-trend-up"></i></button></div>`;
  } catch (error) {
    flightDetails.innerHTML = `<p class="text-danger">${error.message}</p>`;
  }
})();
