import { getUser } from "./data.js";

let loginForm = document.getElementById("loginForm");
let loginEmail = document.getElementById("loginEmail");
let loginPassword = document.getElementById("loginPassword");
let loginError = document.getElementById("loginError");
let rememberMe = document.getElementById("rememberMe");
let showLoginPassword = document.getElementById("showLoginPassword");
let accountsList = document.getElementById("savedAccounts");
let savedAccounts = JSON.parse(localStorage.getItem("savedAccounts")) || [];
savedAccounts.forEach(function (account) {
  let option = document.createElement("option");
  option.value = account.email;
  accountsList.appendChild(option);
});
loginEmail.addEventListener("change", function () {
  let account = savedAccounts.find(function (item) {
    return item.email === loginEmail.value;
  });
  if (account) {
    loginPassword.value = account.password;
  }
});
showLoginPassword.addEventListener("click", function () {
  let icon = showLoginPassword.querySelector("i");
  if (loginPassword.type === "password") {
    loginPassword.type = "text";
    icon.classList.remove("fa-eye");
    icon.classList.add("fa-eye-slash");
  } else {
    loginPassword.type = "password";
    icon.classList.remove("fa-eye-slash");
    icon.classList.add("fa-eye");
  }
});
loginForm.addEventListener("submit", async function (e) {
  e.preventDefault();
  let email = loginEmail.value.trim();
  let password = loginPassword.value;
  if (email === "") {
    loginError.textContent = "Please enter your email.";
    loginEmail.focus();
    return;
  }
  if (password === "") {
    loginError.textContent = "Please enter your password.";
    loginPassword.focus();
    return;
  }
  loginError.textContent = "";
  try {
    let users = await getUser();
    let user = users.find(function (user) {
      return (
        user.email.toLowerCase() === email.toLowerCase() &&
        user.password === password
      );
    });
    if (user) {
      if (rememberMe.checked) {
        let account = savedAccounts.find(function (account) {
          return account.email.toLowerCase() === email.toLowerCase();
        });
        if (account) {
          account.password = password;
        } else {
          savedAccounts.push({ email: email, password: password });
        }
        localStorage.setItem("savedAccounts", JSON.stringify(savedAccounts));
      }
      localStorage.setItem("currentUser", JSON.stringify(user));
      const returnUrl = new URLSearchParams(window.location.search).get(
        "returnUrl",
      );
      window.location.href = returnUrl || "../html/index.html";
    } else {
      loginError.textContent = "Invalid email or password.";
    }
  } catch (error) {
    loginError.textContent = "Something went wrong.";
  }
});

try {
  if (localStorage.getItem("currentUser")) {
    history.to();
  }
} catch (err) {
  console.log(err);
}
