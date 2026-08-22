import {
  getFlights,
  getAirlines,
  getBookings,
  getDestinations,
} from "./data.js";

const currentUser = JSON.parse(localStorage.getItem("currentUser"));
const userId = currentUser?._id;
const bookingSection = document.querySelector(".booking-section");
// Display current user data
const fullName = `${currentUser.firstName} ${currentUser.lastName}`;

document.getElementById("display-name").textContent = fullName;
document.getElementById("full-name").value = fullName;
document.getElementById("email").value = currentUser.email;
document.getElementById("phone").value = currentUser.phone || "";
// console.log(currentUser);
document.getElementById("nationality").value = currentUser.nationality;

loadBookings();
// Load user's bookings
async function loadBookings() {
  const bookings = await getBookings();
  const userBookings = bookings.filter((booking) => booking.userId == userId);
  document.querySelector(".flight-ticket")?.remove();
  if (!userBookings.length) {
    bookingSection.innerHTML += "<p class='no-bookings'>No bookings found.</p>";
    return;
  }
  for (const booking of userBookings) {
    let flights = await getFlights();
    let airlines = await getAirlines();
    let flight = flights.find((flight) => flight.id == booking.flightId);
    let airline = airlines.find((airline) => airline.id == flight.airlineId);
    const ticket = document.createElement("div");
    ticket.className = "flight-ticket";
    ticket.innerHTML = `
                <div class="ticket-header">
                    <span class="airline">
                        ${airline.name} • ${flight.flightNumber}
                    </span>
                    <span class="status ${booking.status}">
                        ${booking.status}
                    </span>
                </div>

                <div class="flight-route">
                    <div class="city">
                        <h3>${flight.from.code}</h3>
                        <p>${flight.from.city}</p>
                    </div>

                    <div class="flight-icon">
                        <i class="fa-solid fa-plane"></i>
                        <div class="line"></div>
                    </div>

                    <div class="city">
                        <h3>${flight.to.code}</h3>
                        <p>${flight.to.city}</p>
                    </div>
                </div>

                <div class="ticket-details">
                    <div class="detail-item">
                        <span>Date</span>
                        <strong>${flight.departureDate}</strong>
                    </div>

                    <div class="detail-item">
                        <span>Time</span>
                        <strong>${flight.departureTime}</strong>
                    </div>

                    <div class="detail-item">
                        <span>Seat</span>
                        <strong>${booking.seat}</strong>
                    </div>

                    <div class="detail-item">
                        <span>Gate</span>
                        <strong>${flight.gate}</strong>
                    </div>
                </div>

                <div class="ticket-actions">
                    <button class="btn-cancel">Cancel Flight</button>
                </div>
            `;

    // Cancel booking
    ticket.querySelector(".btn-cancel").addEventListener("click", async () => {
      const response = await fetch(
        `http://localhost:3000/bookings/${booking.id}`,
        {
          method: "DELETE",
        },
      );
      if (response.ok) {
        ticket.remove();
        alert("Flight cancelled successfully.");
      } else {
        alert("Failed to cancel flight.");
      }
    });
    bookingSection.appendChild(ticket);
  }
}
