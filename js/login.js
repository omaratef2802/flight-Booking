import { login } from "./data.js";

const loginForm = document.getElementById("loginForm");
const loginEmail = document.getElementById("loginEmail");
const loginPassword = document.getElementById("loginPassword");
const loginError = document.getElementById("loginError");
const rememberMe = document.getElementById("rememberMe");
const showLoginPassword = document.getElementById("showLoginPassword");
const accountsList = document.getElementById("savedAccounts");

localStorage.removeItem("savedAccounts");
if (!localStorage.getItem("flightBookingToken")) localStorage.removeItem("currentUser");
const savedEmails = JSON.parse(localStorage.getItem("savedEmails") || "[]");
savedEmails.forEach(email => {
  const option = document.createElement("option");
  option.value = email;
  accountsList?.appendChild(option);
});

loginEmail?.addEventListener("change", () => {
  if (savedEmails.includes(loginEmail.value)) loginPassword.value = "";
});

showLoginPassword?.addEventListener("click", () => {
  const icon = showLoginPassword.querySelector("i");
  loginPassword.type = loginPassword.type === "password" ? "text" : "password";
  icon?.classList.toggle("fa-eye");
  icon?.classList.toggle("fa-eye-slash");
});

loginForm?.addEventListener("submit", async event => {
  event.preventDefault();
  const email = loginEmail.value.trim();
  const password = loginPassword.value;
  loginError.textContent = "";
  if (!email || !password) {
    loginError.textContent = "Please enter your email and password.";
    return;
  }

  try {
    await login(email, password);
    if (rememberMe?.checked && !savedEmails.includes(email)) {
      savedEmails.push(email);
      localStorage.setItem("savedEmails", JSON.stringify(savedEmails));
    }
    const returnUrl = new URLSearchParams(location.search).get("returnUrl");
    location.href = returnUrl || "../html/index.html";
  } catch (error) {
    loginError.textContent = error.message || "Invalid email or password.";
  }
});

if (localStorage.getItem("flightBookingToken")) {
  location.replace("../html/index.html");
}
