import { getFlight, createBooking } from "./data.js";

const summaryDetails = document.querySelector(".summary-details");
const pricingDetails = document.querySelector(".pricing-details");
const paymentFields = document.querySelector(".payment-fields");
const paymentInputs = [...document.querySelectorAll("input[type='radio'][name='payment']")];
const confirmBtn = document.querySelector(".confirm-btn");
const currentUser = JSON.parse(localStorage.getItem("currentUser") || "null");
const flightId = new URLSearchParams(location.search).get("id");
let selectedPaymentMethod = null;
let currentFlight = null;

if (!currentUser || !localStorage.getItem("flightBookingToken")) {
  location.href = `login.html?returnUrl=${encodeURIComponent(location.href)}`;
}

function setPassengerDefaults() {
  const values = {
    first_name: currentUser?.firstName || "",
    last_name: currentUser?.lastName || "",
    email: currentUser?.email || "",
    phone: currentUser?.phone || "",
    nationality: currentUser?.nationality || ""
  };
  Object.entries(values).forEach(([id, value]) => {
    const input = document.getElementById(id);
    if (input && !input.value) input.value = value;
  });
}

paymentInputs.forEach(input => input.addEventListener("change", () => {
  paymentInputs.forEach(item => item.parentElement?.classList.toggle("selected", item.checked));
  selectedPaymentMethod = input.id;
  if (paymentFields) {
    paymentFields.innerHTML = '<p class="text-secondary small mt-3">This is a booking demo. No card, bank account, wallet PIN, or payment credentials are collected. The booking will remain pending until a real payment provider is connected.</p>';
  }
}));

function validatePassenger() {
  const rules = {
    first_name: /^[a-zA-Z ]{2,}$/,
    last_name: /^[a-zA-Z ]{2,}$/,
    email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
    phone: /^[+\d][\d\s-]{7,19}$/,
    nationality: /^[a-zA-Z ]{3,}$/
  };
  let valid = true;
  Object.entries(rules).forEach(([id, pattern]) => {
    const input = document.getElementById(id);
    if (!input) { valid = false; return; }
    const fieldValid = pattern.test(input.value.trim());
    input.style.border = fieldValid ? "" : "1px solid #dc3545";
    if (!fieldValid) valid = false;
  });
  return valid;
}

async function loadFlight() {
  try {
    if (!flightId || !/^\d+$/.test(flightId)) throw new Error("Invalid flight. Please return to search and choose a flight.");
    currentFlight = await getFlight(flightId);
    const airline = currentFlight.airline || {};
    const currency = currentFlight.currency || "USD";
    summaryDetails.innerHTML = `
      <div class="summary-item"><p class="label">Flight</p><p class="value">${airline.name || ""} • ${currentFlight.flightNumber || ""}</p></div>
      <div class="summary-item"><p class="label">Route</p><p class="value">${currentFlight.from.code} → ${currentFlight.to.code}</p></div>
      <div class="summary-item"><p class="label">Departure</p><p class="value">${currentFlight.departureDate} • ${currentFlight.departureTime}</p></div>
      <div class="summary-item"><p class="label">Duration</p><p class="value">${currentFlight.duration || "-"}</p></div>`;
    pricingDetails.innerHTML = `
      <div class="price-row"><span>Base Fare</span><span>${currency} ${currentFlight.fare.baseFare.toLocaleString()}</span></div>
      <div class="price-row"><span>Taxes & Fees</span><span>${currency} ${currentFlight.fare.taxes.toLocaleString()}</span></div>
      <div class="price-row total"><span>Total</span><span>${currency} ${currentFlight.fare.total.toLocaleString()}</span></div>`;
    setPassengerDefaults();
  } catch (error) {
    summaryDetails.textContent = error.message;
    if (confirmBtn) confirmBtn.disabled = true;
  }
}

confirmBtn?.addEventListener("click", async event => {
  event.preventDefault();
  if (!currentFlight) return;
  if (!validatePassenger()) {
    alert("Please complete the passenger information correctly.");
    return;
  }
  if (!selectedPaymentMethod) {
    alert("Please select a preferred payment method.");
    return;
  }

  confirmBtn.disabled = true;
  try {
    const passenger = {
      firstName: document.getElementById("first_name").value.trim(),
      lastName: document.getElementById("last_name").value.trim(),
      email: document.getElementById("email").value.trim(),
      phone: document.getElementById("phone").value.trim(),
      nationality: document.getElementById("nationality").value.trim()
    };
    const result = await createBooking({
      flightId: Number(flightId),
      seat: "",
      paymentMethod: selectedPaymentMethod,
      passenger
    });
    localStorage.setItem("userbooking", JSON.stringify({
      bookingId: result.bookingId,
      flightId: Number(flightId),
      passenger,
      paymentMethod: selectedPaymentMethod,
      status: result.status
    }));
    alert("Booking request created successfully. Its status is pending; no payment was charged.");
    location.href = `../html/success.html?id=${encodeURIComponent(flightId)}`;
  } catch (error) {
    alert(error.message || "Booking failed.");
    confirmBtn.disabled = false;
  }
});

loadFlight();
