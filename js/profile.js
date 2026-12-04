import { getCurrentUser, getFlights, getAirlines, getBookings, cancelBooking } from "./data.js";

const bookingSection = document.querySelector(".booking-section");
const escapeHTML = value => String(value ?? "").replace(/[&<>"']/g, char => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
}[char]));

function showUser(user) {
  const fullName = `${user.firstName || ""} ${user.lastName || ""}`.trim();
  document.getElementById("display-name").textContent = fullName || "Traveler";
  document.getElementById("full-name").value = fullName;
  document.getElementById("email").value = user.email || "";
  document.getElementById("phone").value = user.phone || "";
  document.getElementById("nationality").value = user.nationality || "";
}

function renderPaymentTotals(bookings) {
  const target = document.getElementById("payment-total-values");
  if (!target) return;
  const totals = new Map();
  bookings.filter(booking => String(booking.paymentStatus).toLowerCase() === "paid").forEach(booking => {
    const currency = String(booking.paymentCurrency || "USD").toUpperCase();
    totals.set(currency, (totals.get(currency) || 0) + Number(booking.paymentAmount || 0));
  });
  if (!totals.size) { target.textContent = "No completed payments yet"; return; }
  target.innerHTML = [...totals.entries()].map(([currency, amount]) => {
    const formatted = new Intl.NumberFormat("en-US", { style: "currency", currency }).format(amount);
    return `<span>${escapeHTML(formatted)}</span>`;
  }).join("");
}
async function loadBookings() {
  const [bookings, flights, airlines] = await Promise.all([getBookings(), getFlights(), getAirlines()]);
  renderPaymentTotals(bookings);
  bookingSection.querySelectorAll(".flight-ticket, .no-bookings, .booking-error").forEach(el => el.remove());

  if (!bookings.length) {
    bookingSection.insertAdjacentHTML("beforeend", "<p class='no-bookings'>You have no bookings yet. Your reservations will appear here.</p>");
    return;
  }

  for (const booking of bookings) {
    const flight = flights.find(item => Number(item.id) === Number(booking.flightId));
    if (!flight) continue;
    const airline = airlines.find(item => Number(item.id) === Number(flight.airlineId)) || flight.airline || {};
    const status = String(booking.status || "pending").toLowerCase();
    const ticket = document.createElement("div");
    ticket.className = "flight-ticket";
    ticket.innerHTML = `
      <div class="ticket-header">
        <span class="airline">${escapeHTML(airline.name || "Airline")} • ${escapeHTML(flight.flightNumber || "")}</span>
        <span class="status ${escapeHTML(status)}">${escapeHTML(status)}</span>
      </div>
      <div class="flight-route">
        <div class="city"><h3>${escapeHTML(flight.from.code)}</h3><p>${escapeHTML(flight.from.city)}</p></div>
        <div class="flight-icon"><i class="fa-solid fa-plane"></i><div class="line"></div></div>
        <div class="city"><h3>${escapeHTML(flight.to.code)}</h3><p>${escapeHTML(flight.to.city)}</p></div>
      </div>
      <div class="ticket-details">
        <div class="detail-item"><span>Date</span><strong>${escapeHTML(flight.departureDate)}</strong></div>
        <div class="detail-item"><span>Time</span><strong>${escapeHTML(flight.departureTime)}</strong></div>
        <div class="detail-item"><span>Seat</span><strong>${escapeHTML(booking.seat || "Not assigned")}</strong></div>
        <div class="detail-item"><span>Payment</span><strong>${escapeHTML(booking.paymentStatus || "pending")}</strong></div>
        <div class="detail-item"><span>Gate</span><strong>${escapeHTML(flight.gate || "-")}</strong></div>
      </div>
      <div class="ticket-actions"><button class="btn-cancel" type="button">${status === "cancelled" ? "Cancelled" : "Cancel Flight"}</button></div>`;

    const cancelButton = ticket.querySelector(".btn-cancel");
    cancelButton.disabled = status === "cancelled";
    cancelButton.addEventListener("click", async () => {
      if (!confirm("Are you sure you want to cancel this booking?")) return;
      cancelButton.disabled = true;
      try {
        await cancelBooking(booking.id);
        ticket.querySelector(".status").textContent = "cancelled";
        ticket.querySelector(".status").className = "status cancelled";
        cancelButton.textContent = "Cancelled";
        alert("Booking cancelled successfully.");
      } catch (error) {
        cancelButton.disabled = false;
        alert(error.message || "Could not cancel this booking.");
      }
    });
    bookingSection.appendChild(ticket);
  }
}

async function initProfile() {
  if (!localStorage.getItem("flightBookingToken")) {
    location.href = "../html/login.html?returnUrl=" + encodeURIComponent(location.href);
    return;
  }
  try {
    const user = await getCurrentUser();
    showUser(user);
    await loadBookings();
  } catch (error) {
    localStorage.removeItem("flightBookingToken");
    localStorage.removeItem("currentUser");
    location.href = "../html/login.html?returnUrl=" + encodeURIComponent(location.href);
  }
}

initProfile();
