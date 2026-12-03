import { getFlight, getBookings, createBooking } from "./data.js";

const summaryDetails = document.querySelector(".summary-details");
const pricingDetails = document.querySelector(".pricing-details");
const paymentFields = document.querySelector(".payment-fields");
const paymentInputs = document.querySelectorAll("input[type='radio']");
const confirmBtn = document.querySelector(".confirm-btn");
const currentUser = JSON.parse(localStorage.getItem("currentUser") || "null");
const flightId = new URLSearchParams(location.search).get("id");
let selectedPaymentMethod = null;
let currentFlight = null;

if (!currentUser || !localStorage.getItem("flightBookingToken")) {
  location.href = `login.html?returnUrl=${encodeURIComponent(location.href)}`;
}

function showPaymentFields(method) {
  if (!paymentFields) return;
  if (method === "card") {
    paymentFields.innerHTML = `<div class="card-details">
      <div class="card-number"><label>Card Number *</label><input type="text" id="card_number" placeholder="1234 5678 9012 3456"></div>
      <div class="card-bottom"><div class="expiry"><label>Expiry Date *</label><input type="text" id="expiry" placeholder="MM/YY"></div>
      <div class="cvv"><label>CVV *</label><input type="password" id="cvv" placeholder="123"></div></div>
      <div class="cardholder-name"><label>Cardholder Name *</label><input type="text" id="cardholder" placeholder="John Doe"></div></div>`;
  } else if (method === "bank") {
    paymentFields.innerHTML = `<div class="card-details">
      <div class="card-number"><label>Bank Name *</label><input type="text" id="bank_name"></div>
      <div class="card-bottom"><div class="expiry"><label>Account Number *</label><input type="text" id="account_number"></div>
      <div class="cvv"><label>Branch Code *</label><input type="text" id="branch_code"></div></div>
      <div class="cardholder-name"><label>Account Holder Name *</label><input type="text" id="account_holder"></div></div>`;
  } else {
    paymentFields.innerHTML = `<div class="card-details">
      <div class="card-number"><label>Wallet Provider *</label><input type="text" id="wallet_provider" placeholder="Vodafone Cash"></div>
      <div class="card-bottom"><div class="expiry"><label>Wallet Phone Number *</label><input type="text" id="wallet_phone" placeholder="01XXXXXXXXX"></div>
      <div class="cvv"><label>Wallet PIN *</label><input type="password" id="wallet_pin" placeholder="****"></div></div>
      <div class="cardholder-name"><label>Wallet Owner Name *</label><input type="text" id="wallet_owner"></div></div>`;
  }
}

paymentInputs.forEach(input => input.addEventListener("change", () => {
  paymentInputs.forEach(item => {
    item.parentElement.style.backgroundColor = "transparent";
    item.parentElement.style.border = "none";
  });
  input.parentElement.style.backgroundColor = "white";
  input.parentElement.style.border = "2px solid var(--Frame6)";
  input.parentElement.style.borderRadius = "8px";
  selectedPaymentMethod = input.id;
  showPaymentFields(selectedPaymentMethod);
}));

function validateInput(id, regex) {
  const input = document.getElementById(id);
  if (!input) return false;
  const valid = regex.test(input.value.trim());
  input.style.border = valid ? "" : "1px solid red";
  return valid;
}

function validatePassenger() {
  return validateInput("first_name", /^[a-zA-Z ]{2,}$/) &&
    validateInput("last_name", /^[a-zA-Z ]{2,}$/) &&
    validateInput("email", /^[^\s@]+@[^\s@]+\.[^\s@]+$/) &&
    validateInput("phone", /^01[0125]\d{8}$/) &&
    validateInput("nationality", /^[a-zA-Z ]{3,}$/);
}

function validatePayment() {
  if (!selectedPaymentMethod) {
    alert("Please select a payment method.");
    return false;
  }
  if (selectedPaymentMethod === "card") {
    return validateInput("card_number", /^\d{4}(\s?\d{4}){3}$/) &&
      validateInput("expiry", /^(0[1-9]|1[0-2])\/\d{2}$/) &&
      validateInput("cvv", /^\d{3,4}$/) &&
      validateInput("cardholder", /^[a-zA-Z ]{3,}$/);
  }
  if (selectedPaymentMethod === "bank") {
    return validateInput("bank_name", /^[a-zA-Z ]{3,}$/) &&
      validateInput("account_number", /^\d{8,20}$/) &&
      validateInput("branch_code", /^\d{3,10}$/) &&
      validateInput("account_holder", /^[a-zA-Z ]{3,}$/);
  }
  return validateInput("wallet_provider", /^[a-zA-Z ]{3,}$/) &&
    validateInput("wallet_phone", /^01[0125]\d{8}$/) &&
    validateInput("wallet_pin", /^\d{4,6}$/) &&
    validateInput("wallet_owner", /^[a-zA-Z ]{3,}$/);
}

async function loadFlight() {
  try {
    currentFlight = await getFlight(flightId);
    const airline = currentFlight.airline || {};
    summaryDetails.innerHTML = `
      <div class="summary-item"><p class="label">Flight</p><p class="value">${airline.name || ""}</p></div>
      <div class="summary-item"><p class="label">Route</p><p class="value">${currentFlight.from.code} → ${currentFlight.to.code}</p></div>
      <div class="summary-item"><p class="label">Departure</p><p class="value">${currentFlight.departureTime}</p></div>
      <div class="summary-item"><p class="label">Duration</p><p class="value">${currentFlight.duration}</p></div>`;
    pricingDetails.innerHTML = `
      <div class="price-row"><span>Base Fare</span><span>${currentFlight.fare.baseFare}</span></div>
      <div class="price-row"><span>Taxes & Fees</span><span>${currentFlight.fare.taxes}</span></div>
      <div class="price-row total"><span>Total</span><span>${currentFlight.fare.total}</span></div>`;
  } catch (error) {
    summaryDetails.textContent = error.message;
    confirmBtn.disabled = true;
  }
}

confirmBtn?.addEventListener("click", async event => {
  event.preventDefault();
  if (!currentFlight || !validatePassenger() || !validatePayment()) {
    alert("Please complete the passenger and payment information correctly.");
    return;
  }
  confirmBtn.disabled = true;
  try {
    const bookings = await getBookings();
    const duplicate = bookings.some(item =>
      Number(item.flightId) === Number(flightId) && ["pending", "confirmed"].includes(item.status)
    );
    if (duplicate) throw new Error("You already have a booking for this flight.");

    const passenger = {
      firstName: document.getElementById("first_name").value.trim(),
      lastName: document.getElementById("last_name").value.trim(),
      email: document.getElementById("email").value.trim(),
      phone: document.getElementById("phone").value.trim(),
      nationality: document.getElementById("nationality").value.trim()
    };
    const result = await createBooking({
      flightId: Number(flightId),
      seat: "12A",
      paymentMethod: selectedPaymentMethod,
      passenger
    });
    const booking = {
      bookingId: result.bookingId,
      flightId: Number(flightId),
      seat: "12A",
      passenger,
      paymentMethod: selectedPaymentMethod,
      status: result.status
    };
    localStorage.setItem("userbooking", JSON.stringify(booking));
    alert("Your booking request was created. Payment is pending; no real payment was charged.");
    location.href = `../html/success.html?id=${flightId}`;
  } catch (error) {
    alert(error.message || "Booking failed.");
    confirmBtn.disabled = false;
  }
});

loadFlight();
