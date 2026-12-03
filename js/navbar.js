import { logout } from "./data.js";

const authBtn = document.getElementById("auth-btn");
const profile = document.getElementsByClassName("nav-link")[3];
const isLoggedIn = Boolean(localStorage.getItem("flightBookingToken"));
if (authBtn) {
  authBtn.textContent = isLoggedIn ? "Logout" : "Login";
  if (isLoggedIn) {
    authBtn.style.backgroundColor = "#e70c0c";
    authBtn.style.color = "white";
    if (profile) profile.style.display = "inline-block";
  } else if (profile) {
    profile.style.display = "none";
  }
  authBtn.addEventListener("click", () => {
    if (localStorage.getItem("flightBookingToken")) {
      logout();
      location.reload();
    } else {
      location.href = `login.html?returnUrl=${encodeURIComponent(location.href)}`;
    }
  });
}

const themeToggle = document.getElementById("theme-toggle");
if (themeToggle) {
  const themeIcon = themeToggle.querySelector("i");
  const savedTheme = localStorage.getItem("theme");
  if (savedTheme === "dark") {
    document.body.classList.add("dark-mode");
    themeIcon?.classList.replace("fa-moon", "fa-sun");
  }
  themeToggle.addEventListener("click", () => {
    document.body.classList.toggle("dark-mode");
    const isDark = document.body.classList.contains("dark-mode");
    localStorage.setItem("theme", isDark ? "dark" : "light");
    themeIcon?.classList.toggle("fa-moon", !isDark);
    themeIcon?.classList.toggle("fa-sun", isDark);
  });
}

document.addEventListener("DOMContentLoaded", () => document.body.classList.add("page-ready"));
