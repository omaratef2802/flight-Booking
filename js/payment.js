import {
  getFlight,
  getCurrentUser,
  createBooking,
  confirmDemoPayment
} from "./data.js";

const summaryDetails = document.querySelector(".summary-details");
const pricingDetails = document.querySelector(".pricing-details");
const paymentInputs = [...document.querySelectorAll('input[name="payment"]')];
const confirmBtn = document.querySelector(".confirm-btn");
const alertBox = document.querySelector(".payment-alert");
const demoOutcome = document.querySelector("#demo-outcome");
const passengerForm = document.querySelector(".form");
const flightId = new URLSearchParams(location.search).get("id");

let currentFlight = null;
let selectedPaymentMethod = "";
const pendingBookingKey = `pendingFlightBookingId:${flightId}`;
let pendingBookingId = Number(sessionStorage.getItem(pendingBookingKey)) || 0;
let isProcessing = false;

const currencyFormat = (amount, currency) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency }).format(Number(amount) || 0);

function showMessage(message, type = "info") {
  if (!alertBox) return;
  alertBox.className = `payment-alert ${type}`;
  alertBox.textContent = message;
}

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[char]));
}

function setPassengerDefaults(user) {
  const values = {
    first_name: user.firstName || user.first_name || "",
    last_name: user.lastName || user.last_name || "",
    email: user.email || "",
    phone: user.phone || "",
    nationality: user.nationality || ""
  };
  Object.entries(values).forEach(([id, value]) => {
    const input = document.getElementById(id);
    if (input && !input.value) input.value = value;
  });
}

function renderFlight(flight) {
  const airline = flight.airline || {};
  const currency = flight.currency || "USD";
  const baseFare = flight.fare?.baseFare ?? flight.price;
  const taxes = flight.fare?.taxes ?? 0;
  const total = flight.fare?.total ?? flight.price;

  summaryDetails.innerHTML = `
    <div class="summary-item"><span class="label">Airline & Flight</span><span class="value">${escapeHTML(airline.name || "Airline")} · ${escapeHTML(flight.flightNumber || "")}</span></div>
    <div class="summary-item"><span class="label">Route</span><span class="value">${escapeHTML(flight.from.city)} (${escapeHTML(flight.from.code)}) → ${escapeHTML(flight.to.city)} (${escapeHTML(flight.to.code)})</span></div>
    <div class="summary-item"><span class="label">Departure</span><span class="value">${escapeHTML(flight.departureDate)} · ${escapeHTML(flight.departureTime)}</span></div>
    <div class="summary-item"><span class="label">Duration</span><span class="value">${escapeHTML(flight.duration || "Not specified")}</span></div>`;

  pricingDetails.innerHTML = `
    <div class="price-row"><span>Flight fare</span><span>${currencyFormat(baseFare, currency)}</span></div>
    <div class="price-row"><span>Taxes & fees</span><span>${currencyFormat(taxes, currency)}</span></div>
    <div class="price-row total"><span>Total to pay</span><strong>${currencyFormat(total, currency)}</strong></div>`;

  confirmBtn.innerHTML = `<i class="fa-solid fa-lock"></i> Confirm & Pay ${currencyFormat(total, currency)}`;
}

function validatePassenger() {
  const rules = {
    first_name: /^[\p{L}\p{M}][\p{L}\p{M}\s'-]{1,}$/u,
    last_name: /^[\p{L}\p{M}][\p{L}\p{M}\s'-]{1,}$/u,
    email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
    phone: /^[+\d][\d\s()-]{7,19}$/,
    nationality: /^[\p{L}\p{M}][\p{L}\p{M}\s'-]{1,}$/u
  };
  let firstInvalid = null;

  Object.entries(rules).forEach(([id, pattern]) => {
    const input = document.getElementById(id);
    const valid = Boolean(input && pattern.test(input.value.trim()));
    if (input) {
      input.classList.toggle("is-invalid", !valid);
      input.setAttribute("aria-invalid", String(!valid));
      if (!valid && !firstInvalid) firstInvalid = input;
    }
  });

  if (firstInvalid) {
    firstInvalid.focus();
    showMessage("Please check the passenger information. All fields are required.", "error");
    return false;
  }
  return true;
}

paymentInputs.forEach(input => {
  input.addEventListener("change", () => {
    selectedPaymentMethod = input.value || input.id;
    paymentInputs.forEach(option => {
      option.closest(".card-one, .card-two, .card-three")?.classList.toggle("selected", option.checked);
    });
    confirmBtn.disabled = !currentFlight || isProcessing;
    showMessage(`${input.labels?.[0]?.textContent.trim() || selectedPaymentMethod} selected. This checkout will simulate the payment; no real charge will be made.`, "info");
  });
});

passengerForm?.addEventListener("input", event => {
  if (event.target.matches("input")) {
    event.target.classList.remove("is-invalid");
    event.target.setAttribute("aria-invalid", "false");
  }
});

async function initPaymentPage() {
  if (!localStorage.getItem("flightBookingToken")) {
    location.href = `login.html?returnUrl=${encodeURIComponent(location.href)}`;
    return;
  }

  try {
    if (!flightId || !/^\d+$/.test(flightId)) {
      throw new Error("The flight ID is missing or invalid. Please go back and select a flight.");
    }

    const [user, flight] = await Promise.all([getCurrentUser(), getFlight(flightId)]);
    currentFlight = flight;
    renderFlight(flight);
    setPassengerDefaults(user);
    confirmBtn.disabled = true;
    showMessage("Your flight is ready. Complete passenger details and select a payment method.", "info");
  } catch (error) {
    showMessage(error.message || "We could not load this checkout. Please try again.", "error");
    confirmBtn.disabled = true;
  }
}

async function processPayment() {
  if (isProcessing || !currentFlight) return;
  if (!validatePassenger()) return;
  if (!selectedPaymentMethod) {
    showMessage("Please select Card, Bank or Wallet before continuing.", "error");
    return;
  }

  isProcessing = true;
  confirmBtn.disabled = true;
  confirmBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Processing demo payment...';
  showMessage("Creating your booking securely...", "info");

  try {
    const passenger = {
      firstName: document.getElementById("first_name").value.trim(),
      lastName: document.getElementById("last_name").value.trim(),
      email: document.getElementById("email").value.trim(),
      phone: document.getElementById("phone").value.trim(),
      nationality: document.getElementById("nationality").value.trim()
    };
    if (!pendingBookingId) {
      const booking = await createBooking({
        flightId: Number(flightId),
        seat: "",
        paymentMethod: selectedPaymentMethod,
        passenger
      });
      pendingBookingId = Number(booking.bookingId);
      sessionStorage.setItem(pendingBookingKey, String(pendingBookingId));
    }

    showMessage("Booking created. Running the demo payment...", "info");
    const payment = await confirmDemoPayment(pendingBookingId, selectedPaymentMethod, demoOutcome?.value || "success");
    if (payment.success === false || payment.paymentStatus === "failed") {
      showMessage(`Demo payment declined (${payment.transactionReference || "test transaction"}). Your booking is still pending. Choose successful payment and try again.`, "error");
      confirmBtn.disabled = false;
      confirmBtn.innerHTML = '<i class="fa-solid fa-rotate-right"></i> Retry Demo Payment';
      return;
    }

    localStorage.setItem("userbooking", JSON.stringify({
      bookingId: payment.bookingId || pendingBookingId,
      flightId: Number(flightId),
      passenger,
      paymentMethod: selectedPaymentMethod,
      status: payment.bookingStatus || "confirmed",
      paymentStatus: payment.paymentStatus || "paid",
      demo: true,
      transactionReference: payment.transactionReference || ""
    }));

    showMessage("Demo payment successful! Opening your booking confirmation...", "success");
    sessionStorage.removeItem(pendingBookingKey);
    location.href = `success.html?id=${encodeURIComponent(flightId)}&bookingId=${encodeURIComponent(pendingBookingId)}`;
  } catch (error) {
    showMessage(error.message || "We could not complete the booking. Please try again.", "error");
    confirmBtn.disabled = false;
    confirmBtn.innerHTML = '<i class="fa-solid fa-lock"></i> Try Again';
  } finally {
    isProcessing = false;
  }
}

confirmBtn?.addEventListener("click", processPayment);
initPaymentPage();
