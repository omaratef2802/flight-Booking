const form = document.getElementById("forgotPasswordForm");
const savedTheme = localStorage.getItem("theme");
if (savedTheme === "dark") document.body.classList.add("dark-mode");

form?.addEventListener("submit", event => {
  event.preventDefault();
  alert("Password reset by email is not enabled in this local version yet. Your account remains secure; please contact the project administrator.");
});
