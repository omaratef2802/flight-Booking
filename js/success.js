import { getFlight } from "./data.js";

const booking = JSON.parse(localStorage.getItem("userbooking") || "null");
const flightId = new URLSearchParams(location.search).get("id");
const nameAirline = document.querySelector(".title-company");
const place = document.querySelector(".place");
const dateAndTime = document.querySelector(".dateandtime");
const gateAndSeat = document.querySelector(".gatandseat");
const personalInfo = document.querySelector(".info_personel");

(async function renderConfirmation() {
  try {
    if (!booking) throw new Error("Booking information was not found.");
    const flight = await getFlight(flightId);
    const airline = flight.airline || {};
    nameAirline.innerHTML = `<img src="${airline.logo || ""}" alt="" width="50"><p>${airline.name || ""}</p>`;
    place.innerHTML = `<span>${flight.from.code}</span>
      <div class="flight-duration"><div class="flight-line"><span class="dot"></span><span class="line"></span><span class="plane">✈</span><span class="line"></span><span class="dot"></span></div>
      <div class="duration">${flight.duration}</div><div class="stops">${flight.stopLabel}</div></div><span>${flight.to.code}</span>`;
    dateAndTime.innerHTML = `<div class="date"><p>Date:</p><span>${flight.departureDate}</span></div>
      <div class="time"><p>Time:</p><span>${flight.departureTime}</span></div>`;
    gateAndSeat.innerHTML = `<div class="gate"><p>Gate:</p><span>${flight.gate || "-"}</span></div>
      <div class="flightno"><p>Flight No:</p><span>${flight.flightNumber}</span></div>
      <div class="seat"><p>Seat:</p><span>${booking.seat || "Not assigned"}</span></div>
      <div class="duration"><p>Duration:</p><span>${flight.duration}</span></div>`;
    const passenger = booking.passenger || {};
    personalInfo.innerHTML = `<div class="one"><div class="name"><p>Name:</p><span>${passenger.firstName || ""} ${passenger.lastName || ""}</span></div>
      <div class="phone"><p>Phone:</p><span>${passenger.phone || ""}</span></div></div>
      <div class="two"><div class="email"><p>Email:</p><span>${passenger.email || ""}</span></div>
      <div class="nationali"><p>Nationality:</p><span>${passenger.nationality || ""}</span></div></div>`;
  } catch (error) {
    personalInfo.textContent = error.message;
  }
})();
