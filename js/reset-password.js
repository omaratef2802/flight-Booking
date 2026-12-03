const form = document.getElementById("resetPasswordForm");
const savedTheme = localStorage.getItem("theme");
if (savedTheme === "dark") document.body.classList.add("dark-mode");

form?.addEventListener("submit", event => {
  event.preventDefault();
  alert("Password reset is not enabled until an email verification provider is configured. No password has been changed.");
});
