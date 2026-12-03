import { getOffers, getDestinations } from "./data.js";

const offersContainer = document.querySelector(".offers-container");

(async function loadOffers() {
  try {
    const [offers, destinations] = await Promise.all([getOffers(), getDestinations()]);
    const destinationById = new Map(destinations.map(item => [Number(item.id), item]));
    offersContainer.innerHTML = "";

    for (const offer of offers) {
      const tagsHTML = (offer.destinationIds || [])
        .map(id => destinationById.get(Number(id)))
        .filter(Boolean)
        .map(item => `<div class="destination-tag">${item.name}</div>`)
        .join("");
      const card = document.createElement("div");
      card.className = "offer-card col-12 col-md-4";
      card.innerHTML = `
        <div class="image-container p-0">
          <span class="off">${offer.discountPercent}% OFF</span>
          <img src="../${offer.image || ""}" alt="${offer.title}">
        </div>
        <div class="body">
          <h6 class="card-title">${offer.title}</h6>
          <p class="card-description">${offer.description || ""}</p>
          <div class="tags">${tagsHTML}</div>
          <hr>
          <div class="cta">
            <div class="valid-until"><p class="m-0">Valid Until</p><h6>${offer.validUntil || "While available"}</h6></div>
            <button class="offer-details">Explore Offer</button>
          </div>
        </div>`;
      card.querySelector("button").addEventListener("click", () => {
        location.href = `offer-flights.html?id=${offer.id}`;
      });
      offersContainer.appendChild(card);
    }
  } catch (error) {
    offersContainer.innerHTML = `<p class="text-danger">${error.message}</p>`;
  }
})();
