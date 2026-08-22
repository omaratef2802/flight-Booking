import { getDestinations, getOffers } from "./data.js";
(async function getData() {
  const destinations = await getDestinations();
  const offers = await getOffers();
  renderOffers(offers, destinations);
})();
const offersContainer = document.getElementsByClassName("offers-container")[0];
function renderOffers(offers, destinations) {
  offersContainer.innerHTML = "";
  for (const offer of offers) {
    const tagsHTML = offer.destinationIds
      .map(
        (tag) => `<div class="destination-tag">${destinations[tag].name}</div>`,
      )
      .join("");
    const offerCard = document.createElement("div");
    offerCard.classList.add("offer-card", "col-12", "col-md-4");

    offerCard.innerHTML = `
         <div class="image-container p-0">
            <span class="off">${offer.discountPercent}% OFF</span>
            <img src="../images/destination/paris.jpg">
        </div>
        <div class="body">
         <h6 class="card-title">${offer.title}</h6>
         <p class="card-description">${offer.description}</p>
         <div class="tags">
            ${tagsHTML}
         </div>
         <hr>
         <div class="cta">
            <div class="valid-until">
                <p  class="m-0">Valid Until</p>
                <h6>${offer.validUntil}</h6>
            </div>
         </div>
         </div>
       
       `;
    offersContainer.appendChild(offerCard);
  }
}
