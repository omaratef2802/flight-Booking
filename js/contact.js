const navbar = document.getElementById("navbar");
const themeToggle = document.getElementById("theme-toggle");
const themeIcon = themeToggle ? themeToggle.querySelector("i") : null;
if (localStorage.getItem("theme") === "dark") {
  document.body.classList.add("dark-mode");
  themeIcon?.classList.replace("fa-moon", "fa-sun");
}
themeToggle?.addEventListener("click", () => {
  document.body.classList.toggle("dark-mode");
  const dark = document.body.classList.contains("dark-mode");
  localStorage.setItem("theme", dark ? "dark" : "light");
  themeIcon?.classList.toggle("fa-moon", !dark);
  themeIcon?.classList.toggle("fa-sun", dark);
});
function logout() {
  localStorage.removeItem("currentUser");
  localStorage.removeItem("flightBookingToken");
  window.location.href = "../html/login.html";
}
document.getElementById("desktopLogout")?.addEventListener("click", logout);
document.getElementById("mobileLogout")?.addEventListener("click", event => {
  event.preventDefault();
  logout();
});
document.body.classList.add("page-ready");
window.addEventListener("scroll", () => {
  if (!navbar) return;
  navbar.classList.toggle("scrolled", window.scrollY > 50);
});
