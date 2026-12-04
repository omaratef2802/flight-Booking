import { getFlight, getBookings } from "./data.js";

const flightId = new URLSearchParams(location.search).get("id");
const bookingId = new URLSearchParams(location.search).get("bookingId");
const nameAirline = document.querySelector(".title-company");
const place = document.querySelector(".place");
const dateAndTime = document.querySelector(".dateandtime");
const gateAndSeat = document.querySelector(".gatandseat");
const personalInfo = document.querySelector(".info_personel");
const confirmationText = document.querySelector(".confirm span");
const confirmationTitle = document.querySelector(".confirm p");

const escapeHTML = value => String(value ?? "").replace(/[&<>"']/g, char => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
}[char]));

(async function renderConfirmation() {
  try {
    if (!localStorage.getItem("flightBookingToken")) throw new Error("Please sign in to view your booking confirmation.");
    if (!flightId || !bookingId) throw new Error("Booking reference is missing. Open your booking from the Profile page.");

    const [flight, bookings] = await Promise.all([getFlight(flightId), getBookings()]);
    const booking = bookings.find(item => Number(item.id) === Number(bookingId));
    if (!booking) throw new Error("We could not find this booking in your account.");

    const airline = flight.airline || {};
    const passenger = booking.passenger || {};
    const isPaid = booking.paymentStatus === "paid";
    const transactionReference = booking.transactionReference || "";

    confirmationTitle.textContent = isPaid ? "Booking Confirmed!" : "Booking Created";
    confirmationText.textContent = isPaid
      ? "Your demo payment was successful. No real money was charged."
      : "Your booking is saved, but payment is not completed.";

    nameAirline.innerHTML = `<img src="${escapeHTML(airline.logo || "")}" alt="" width="50"><p>${escapeHTML(airline.name || "Airline")}</p><small>Booking #${escapeHTML(booking.id)}</small>`;
    place.innerHTML = `<span>${escapeHTML(flight.from.code)}</span>
      <div class="flight-duration"><div class="flight-line"><span class="dot"></span><span class="line"></span><span class="plane">✈</span><span class="line"></span><span class="dot"></span></div>
      <div class="duration">${escapeHTML(flight.duration || "")}</div><div class="stops">${escapeHTML(flight.stopLabel || "")}</div></div><span>${escapeHTML(flight.to.code)}</span>`;
    dateAndTime.innerHTML = `<div class="date"><p>Date:</p><span>${escapeHTML(flight.departureDate)}</span></div>
      <div class="time"><p>Time:</p><span>${escapeHTML(flight.departureTime)}</span></div>`;
    gateAndSeat.innerHTML = `<div class="gate"><p>Gate:</p><span>${escapeHTML(flight.gate || "-")}</span></div>
      <div class="flightno"><p>Flight No:</p><span>${escapeHTML(flight.flightNumber)}</span></div>
      <div class="seat"><p>Seat:</p><span>${escapeHTML(booking.seat || "Not assigned")}</span></div>
      <div class="duration"><p>Payment:</p><span>${isPaid ? "Demo paid" : escapeHTML(booking.paymentStatus || "Pending")}</span></div>`;
    personalInfo.innerHTML = `<div class="transaction-reference"><p>Transaction Reference:</p><span>${escapeHTML(transactionReference || "Not generated")}</span></div><div class="one"><div class="name"><p>Passenger:</p><span>${escapeHTML(passenger.firstName)} ${escapeHTML(passenger.lastName)}</span></div>
      <div class="phone"><p>Phone:</p><span>${escapeHTML(passenger.phone)}</span></div></div>
      <div class="two"><div class="email"><p>Email:</p><span>${escapeHTML(passenger.email)}</span></div>
      <div class="nationali"><p>Nationality:</p><span>${escapeHTML(passenger.nationality)}</span></div></div>`;
  } catch (error) {
    confirmationTitle.textContent = "Booking details unavailable";
    confirmationText.textContent = error.message;
  }
})();
