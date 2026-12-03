import { signup } from "./data.js";

const registerForm = document.getElementById("registerForm");
const password = document.getElementById("password");
const confirmPassword = document.getElementById("confirmPassword");
const showPassword = document.getElementById("showPassword");
const showConfirmPassword = document.getElementById("showConfirmPassword");

function togglePassword(button, input) {
  button?.addEventListener("click", () => {
    const icon = button.querySelector("i");
    input.type = input.type === "password" ? "text" : "password";
    icon?.classList.toggle("fa-eye");
    icon?.classList.toggle("fa-eye-slash");
  });
}
togglePassword(showPassword, password);
togglePassword(showConfirmPassword, confirmPassword);

registerForm?.addEventListener("submit", async event => {
  event.preventDefault();
  const fields = {
    firstName: document.getElementById("firstName"),
    lastName: document.getElementById("lastName"),
    email: document.getElementById("email"),
    phone: document.getElementById("phone"),
    nationality: document.getElementById("nationality")
  };
  const errorIds = ["firstNameError", "lastNameError", "emailError", "passwordError",
    "confirmPasswordError", "phoneError", "nationalityError", "termsError", "idError"];
  errorIds.forEach(id => { const el = document.getElementById(id); if (el) el.textContent = ""; });

  const required = [["firstName", "First name"], ["lastName", "Last name"], ["email", "Email"],
    ["phone", "Phone"], ["nationality", "Nationality"]];
  for (const [key, label] of required) {
    if (!fields[key].value.trim()) {
      const error = document.getElementById(key + "Error");
      if (error) error.textContent = label + " is required.";
      fields[key].focus();
      return;
    }
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fields.email.value.trim())) {
    document.getElementById("emailError").textContent = "Invalid email address.";
    return;
  }
  if (!/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/.test(password.value)) {
    document.getElementById("passwordError").textContent =
      "Use at least 8 characters with uppercase, lowercase and a number.";
    return;
  }
  if (password.value !== confirmPassword.value) {
    document.getElementById("confirmPasswordError").textContent = "Passwords do not match.";
    return;
  }
  if (!/^01[0125]\d{8}$/.test(fields.phone.value.trim())) {
    document.getElementById("phoneError").textContent = "Invalid Egyptian phone number.";
    return;
  }
  if (!document.getElementById("terms").checked) {
    document.getElementById("termsError").textContent = "Please accept the terms.";
    return;
  }

  try {
    await signup({
      firstName: fields.firstName.value.trim(),
      lastName: fields.lastName.value.trim(),
      email: fields.email.value.trim(),
      password: password.value,
      phone: fields.phone.value.trim(),
      nationality: fields.nationality.value
    });
    location.href = "../html/index.html";
  } catch (error) {
    document.getElementById("emailError").textContent = error.message || "Could not create account.";
  }
});
