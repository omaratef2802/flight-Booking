const API_BASE = "http://localhost/flight-booking-api";

export function getToken() {
  return localStorage.getItem("flightBookingToken");
}

export async function apiRequest(path, options = {}) {
  const headers = { "Content-Type": "application/json", ...(options.headers || {}) };
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  const response = await fetch(`${API_BASE}${path}`, { ...options, headers });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(body.message || `Request failed (${response.status})`);
  return body;
}

function parseJSON(value, fallback = []) {
  if (Array.isArray(value)) return value;
  if (!value) return fallback;
  try { return JSON.parse(value); } catch { return fallback; }
}

function mapAirline(row) {
  return { ...row, id: Number(row.id), legacyId: row.legacy_id, logo: row.logo || "" };
}

function mapDestination(row) {
  return {
    ...row, id: Number(row.id), legacyId: row.legacy_id,
    startingPrice: Number(row.starting_price || 0), currency: row.currency || "USD",
    featured: Boolean(Number(row.featured))
  };
}

function mapFlight(row) {
  const amenities = parseJSON(row.amenities, []);
  return {
    ...row,
    id: Number(row.id),
    airlineId: Number(row.airline_id),
    flightNumber: row.flight_number,
    departureDate: row.departure_date,
    departureTime: String(row.departure_time || "").slice(0, 5),
    arrivalTime: String(row.arrival_time || "").slice(0, 5),
    from: {
      airportId: Number(row.departure_airport_id),
      code: row.departure_code || "",
      city: row.departure_city || row.departure_airport || ""
    },
    to: {
      airportId: Number(row.arrival_airport_id),
      code: row.arrival_code || "",
      city: row.arrival_city || row.arrival_airport || ""
    },
    price: Number(row.price || 0),
    currency: row.currency || "USD",
    stops: Number(row.stops || 0),
    stopLabel: row.stop_label || (Number(row.stops) === 0 ? "Non-stop" : `${row.stops} Stop(s)`),
    baggage: {
      carryOn: row.carry_on || "Not specified",
      checkedBag: row.checked_bag || "Not specified",
      extraBag: row.extra_bag || "Not specified"
    },
    amenities: amenities.map(item => typeof item === "string" ? ({ name: item, icon: "fa-solid fa-check" }) : item),
    fare: {
      baseFare: Number(row.base_fare ?? row.price ?? 0),
      taxes: Number(row.taxes || 0),
      total: Number(row.total_fare ?? row.price ?? 0)
    },
    cancellationPolicy: row.cancellation_policy || "Not specified",
    checkIn: row.check_in || "Not specified",
    travelRequirements: row.travel_requirements || "Not specified",
    airline: row.airline_name ? {
      id: Number(row.airline_id), name: row.airline_name, code: row.airline_code, logo: row.airline_logo || ""
    } : undefined
  };
}

function mapBooking(row) {
  return {
    ...row,
    id: Number(row.id),
    userId: Number(row.user_id),
    flightId: Number(row.flight_id),
    seat: row.seat || "",
    paymentMethod: row.payment_method_name || "",
    bookingDate: row.booking_date,
    passenger: row.passenger || {
      firstName: row.firstName || "", lastName: row.lastName || "",
      email: row.email || "", phone: row.phone || "", nationality: row.nationality || ""
    }
  };
}

export async function getUser() {
  const user = JSON.parse(localStorage.getItem("currentUser") || "null");
  return user ? [user] : [];
}

export async function getDestinations() {
  return (await apiRequest("/destinations")).map(mapDestination);
}

export async function getAirlines() {
  return (await apiRequest("/airlines")).map(mapAirline);
}

export async function getAirports() {
  return apiRequest("/airports");
}

export async function getOffers() {
  const rows = await apiRequest("/offers");
  return Promise.all(rows.map(async row => {
    const related = await apiRequest(`/offers/${row.id}`);
    return {
      ...row, id: Number(row.id), discountPercent: Number(row.discount_percent || 0),
      validUntil: row.valid_until, destinationIds: (related.destinationIds || []).map(Number),
      flightIds: (related.flightIds || []).map(Number)
    };
  }));
}

export async function getFlights() {
  return (await apiRequest("/flights")).map(mapFlight);
}

export async function getFlight(id) {
  return mapFlight(await apiRequest(`/flights/${id}`));
}

export async function getBookings() {
  return (await apiRequest("/bookings")).map(mapBooking);
}

export async function createBooking(booking) {
  return apiRequest("/bookings", { method: "POST", body: JSON.stringify(booking) });
}

export async function cancelBooking(id) {
  return apiRequest(`/bookings/${id}`, { method: "DELETE" });
}

export async function login(email, password) {
  const result = await apiRequest("/auth/login", {
    method: "POST", body: JSON.stringify({ email, password })
  });
  localStorage.setItem("flightBookingToken", result.token);
  const user = { ...result.user, _id: result.user.id };
  localStorage.setItem("currentUser", JSON.stringify(user));
  return user;
}

export async function signup(userData) {
  const result = await apiRequest("/auth/signup", {
    method: "POST", body: JSON.stringify(userData)
  });
  localStorage.setItem("flightBookingToken", result.token);
  const user = { ...result.user, _id: result.user.id };
  localStorage.setItem("currentUser", JSON.stringify(user));
  return user;
}

export function logout() {
  localStorage.removeItem("flightBookingToken");
  localStorage.removeItem("currentUser");
}
