import { getFlights, getAirlines, getBookings, cancelBooking } from "./data.js";

const currentUser = JSON.parse(localStorage.getItem("currentUser") || "null");
if (!currentUser || !localStorage.getItem("flightBookingToken")) {
  location.href = "../html/login.html?returnUrl=" + encodeURIComponent(location.href);
  throw new Error("Authentication required");
}
const bookingSection = document.querySelector(".booking-section");
const fullName = `${currentUser.firstName || ""} ${currentUser.lastName || ""}`.trim();
document.getElementById("display-name").textContent = fullName;
document.getElementById("full-name").value = fullName;
document.getElementById("email").value = currentUser.email || "";
document.getElementById("phone").value = currentUser.phone || "";
document.getElementById("nationality").value = currentUser.nationality || "";

async function loadBookings() {
  try {
    const [bookings, flights, airlines] = await Promise.all([getBookings(), getFlights(), getAirlines()]);
    bookingSection.querySelectorAll(".flight-ticket, .no-bookings").forEach(el => el.remove());
    if (!bookings.length) {
      bookingSection.insertAdjacentHTML("beforeend", "<p class='no-bookings'>No bookings found.</p>");
      return;
    }
    for (const booking of bookings) {
      const flight = flights.find(item => Number(item.id) === Number(booking.flightId));
      if (!flight) continue;
      const airline = airlines.find(item => Number(item.id) === Number(flight.airlineId)) || flight.airline || {};
      const ticket = document.createElement("div");
      ticket.className = "flight-ticket";
      ticket.innerHTML = `
        <div class="ticket-header"><span class="airline">${airline.name || ""} • ${flight.flightNumber || ""}</span>
          <span class="status ${booking.status}">${booking.status}</span></div>
        <div class="flight-route">
          <div class="city"><h3>${flight.from.code}</h3><p>${flight.from.city}</p></div>
          <div class="flight-icon"><i class="fa-solid fa-plane"></i><div class="line"></div></div>
          <div class="city"><h3>${flight.to.code}</h3><p>${flight.to.city}</p></div>
        </div>
        <div class="ticket-details">
          <div class="detail-item"><span>Date</span><strong>${flight.departureDate}</strong></div>
          <div class="detail-item"><span>Time</span><strong>${flight.departureTime}</strong></div>
          <div class="detail-item"><span>Seat</span><strong>${booking.seat || "Not assigned"}</strong></div>
          <div class="detail-item"><span>Gate</span><strong>${flight.gate || "-"}</strong></div>
        </div>
        <div class="ticket-actions"><button class="btn-cancel">Cancel Flight</button></div>`;
      ticket.querySelector(".btn-cancel").addEventListener("click", async () => {
        if (!confirm("Are you sure you want to cancel this booking?")) return;
        try {
          await cancelBooking(booking.id);
          ticket.remove();
          alert("Booking cancelled successfully.");
        } catch (error) { alert(error.message); }
      });
      bookingSection.appendChild(ticket);
    }
  } catch (error) {
    bookingSection.insertAdjacentHTML("beforeend", `<p class="text-danger">${error.message}</p>`);
  }
}
loadBookings();
