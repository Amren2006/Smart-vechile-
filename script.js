const STORAGE_KEY = "smartVehicleTrackerDemo_v1";
const sampleVehicles = [
  { id: crypto.randomUUID(), type: "Bike", model: "Demo commuter bike", plate: "TN10AB1234", status: "SAFE", lat: 13.0827, lng: 80.2707 },
  { id: crypto.randomUUID(), type: "Car", model: "Demo family car", plate: "TN22CD5678", status: "SAFE", lat: 13.0604, lng: 80.2496 }
];
let state = loadState();
let map, marker;

function loadState() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (saved && Array.isArray(saved.vehicles) && Array.isArray(saved.alerts) && Array.isArray(saved.history)) return saved;
  } catch (error) { console.warn("Could not read demo data", error); }
  return { vehicles: sampleVehicles, alerts: [], history: [] };
}
function saveState() { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); }
function escapeText(value) {
  return String(value).replace(/[&<>"']/g, ch => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[ch]));
}
function toast(message) {
  const el = document.getElementById("toast");
  el.textContent = message; el.classList.add("show");
  setTimeout(() => el.classList.remove("show"), 2500);
}
function statusClass(status) {
  return ({ SAFE:"status-safe", SUSPICIOUS:"status-suspicious", STOLEN:"status-stolen", RECOVERED:"status-recovered" })[status] || "status-safe";
}
function render() {
  const bikes = state.vehicles.filter(v => v.type === "Bike").length;
  const cars = state.vehicles.filter(v => v.type === "Car").length;
  document.getElementById("totalCount").textContent = state.vehicles.length;
  document.getElementById("bikeCount").textContent = bikes;
  document.getElementById("carCount").textContent = cars;
  document.getElementById("alertCount").textContent = state.alerts.filter(a => a.status === "OPEN").length;

  const query = document.getElementById("searchInput").value.trim().toLowerCase();
  const type = document.getElementById("typeFilter").value;
  const filtered = state.vehicles.filter(v => (type === "all" || v.type === type) &&
    (v.plate.toLowerCase().includes(query) || v.model.toLowerCase().includes(query)));
  const rows = document.getElementById("vehicleRows");
  rows.innerHTML = filtered.map(v => `<tr>
    <td>${v.type === "Bike" ? "🏍" : "🚘"} ${escapeText(v.model)}<span class="sub-cell">Demo vehicle</span></td>
    <td>${escapeText(v.plate)}</td><td>${v.type}</td>
    <td><span class="status ${statusClass(v.status)}">${v.status}</span></td>
    <td><button class="row-btn" data-track="${v.id}">View location</button></td></tr>`).join("");
  document.getElementById("emptyVehicles").hidden = filtered.length > 0;
  rows.querySelectorAll("[data-track]").forEach(btn => btn.addEventListener("click", () => {
    document.getElementById("mapVehicle").value = btn.dataset.track; updateMap();
    document.getElementById("tracking").scrollIntoView({ behavior:"smooth" });
  }));
  populateVehicleSelects();
  renderAlerts();
  renderHistory();
  updateMap();
}
function populateVehicleSelects() {
  ["mapVehicle", "eventVehicle"].forEach(id => {
    const select = document.getElementById(id), previous = select.value;
    select.innerHTML = state.vehicles.map(v => `<option value="${v.id}">${escapeText(v.plate)} — ${v.type}</option>`).join("");
    if (state.vehicles.some(v => v.id === previous)) select.value = previous;
  });
  const disabled = state.vehicles.length === 0;
  ["mapVehicle","eventVehicle","eventType","simulateAlert","moveVehicle"].forEach(id => document.getElementById(id).disabled = disabled);
}
function renderAlerts() {
  const host = document.getElementById("alertsList");
  const open = state.alerts.filter(a => a.status === "OPEN");
  host.innerHTML = open.length ? open.map(a => `<div class="alert-item">
    <div><strong>⚠ ${escapeText(a.plate)} — ${escapeText(a.event.replaceAll("_"," "))}</strong><p>${escapeText(a.time)} · ${escapeText(a.message)}</p></div>
    <div class="alert-actions"><button class="row-btn" data-confirm="${a.id}">Confirm theft</button><button class="row-btn" data-dismiss="${a.id}">Dismiss</button></div>
  </div>`).join("") : '<p class="muted">No open security alerts. Use the simulator to generate a sample event.</p>';
  host.querySelectorAll("[data-confirm]").forEach(b => b.addEventListener("click", () => setVehicleStatus(b.dataset.confirm, "STOLEN")));
  host.querySelectorAll("[data-dismiss]").forEach(b => b.addEventListener("click", () => dismissAlert(b.dataset.dismiss)));
}
function renderHistory() {
  const host = document.getElementById("historyList");
  host.innerHTML = state.history.length ? state.history.slice(0,30).map(h => `<div class="history-item"><div><strong>${escapeText(h.title)}</strong><p>${escapeText(h.detail)}</p></div><span class="sub-cell">${escapeText(h.time)}</span></div>`).join("") : '<p class="muted">No activity recorded yet.</p>';
}
function logHistory(title, detail) {
  state.history.unshift({ id: crypto.randomUUID(), title, detail, time: new Date().toLocaleString() });
}
function addAlert(vehicle, event) {
  const alert = { id: crypto.randomUUID(), plate: vehicle.plate, vehicleId: vehicle.id, event,
    time: new Date().toLocaleString(), message: "Suspicious activity detected in simulation", status: "OPEN" };
  state.alerts.unshift(alert);
  logHistory("Security event generated", `${vehicle.plate}: ${event.replaceAll("_"," ")}`);
  saveState(); render(); toast("Demo security alert generated.");
}
function setVehicleStatus(alertId, status) {
  const alert = state.alerts.find(a => a.id === alertId);
  if (!alert) return;
  const vehicle = state.vehicles.find(v => v.id === alert.vehicleId);
  if (vehicle) vehicle.status = status;
  alert.status = "REVIEWED";
  logHistory(status === "STOLEN" ? "Theft confirmed in demo" : "Vehicle status updated", alert.plate + " → " + status);
  saveState(); render(); toast("Vehicle status updated.");
}
function dismissAlert(id) {
  const alert = state.alerts.find(a => a.id === id);
  if (!alert) return;
  alert.status = "DISMISSED";
  logHistory("Alert dismissed", alert.plate + ": " + alert.event);
  saveState(); render(); toast("Alert dismissed.");
}
function initMap() {
  const mapEl = document.getElementById("map");
  if (!window.L) {
    mapEl.innerHTML = '<div style="padding:24px;color:#dcecff">Map library could not load. Check your internet connection. Other demo features still work.</div>';
    return;
  }
  map = L.map("map").setView([13.0827, 80.2707], 12);
  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
  }).addTo(map);
  marker = L.marker([13.0827, 80.2707]).addTo(map).bindPopup("Sample vehicle location");
}
function updateMap() {
  const id = document.getElementById("mapVehicle").value;
  const vehicle = state.vehicles.find(v => v.id === id);
  const caption = document.getElementById("locationText");
  if (!vehicle) { caption.textContent = "Add a vehicle to display a demo location."; return; }
  caption.textContent = `${vehicle.plate} · Sample coordinates: ${vehicle.lat.toFixed(5)}, ${vehicle.lng.toFixed(5)} · Not a real vehicle location.`;
  if (map && marker) {
    marker.setLatLng([vehicle.lat, vehicle.lng]).bindPopup(`${escapeText(vehicle.plate)}<br>Simulated location`).openPopup();
    map.setView([vehicle.lat, vehicle.lng], 13);
    setTimeout(() => map.invalidateSize(), 100);
  }
}
function simulateMovement() {
  const vehicle = state.vehicles.find(v => v.id === document.getElementById("mapVehicle").value);
  if (!vehicle) return;
  // Move the sample marker slightly within the demonstration map area.
  vehicle.lat += (Math.random() - 0.5) * 0.008;
  vehicle.lng += (Math.random() - 0.5) * 0.008;
  logHistory("Simulated GPS update", `${vehicle.plate}: ${vehicle.lat.toFixed(5)}, ${vehicle.lng.toFixed(5)}`);
  saveState(); updateMap(); renderHistory(); toast("Demo location updated.");
}

const dialog = document.getElementById("vehicleDialog");
document.getElementById("openAdd").addEventListener("click", () => { document.getElementById("formError").textContent = ""; dialog.showModal(); });
function closeDialog() { dialog.close(); document.getElementById("vehicleForm").reset(); }
document.getElementById("closeDialog").addEventListener("click", closeDialog);
document.getElementById("cancelAdd").addEventListener("click", closeDialog);
document.getElementById("vehicleForm").addEventListener("submit", event => {
  event.preventDefault();
  const type = document.getElementById("newType").value;
  const model = document.getElementById("newModel").value.trim();
  const plate = document.getElementById("newPlate").value.trim().toUpperCase().replace(/\s+/g,"");
  const error = document.getElementById("formError");
  if (!model || !plate) { error.textContent = "Please enter the model and registration number."; return; }
  if (!/^[A-Z]{2}\d{1,2}[A-Z]{1,3}\d{1,4}$/.test(plate)) { error.textContent = "Enter a sample plate in a format like TN01AB1234."; return; }
  if (state.vehicles.some(v => v.plate === plate)) { error.textContent = "That demo registration number already exists."; return; }
  state.vehicles.push({ id: crypto.randomUUID(), type, model, plate, status:"SAFE", lat:13.0827 + (Math.random()-.5)*.04, lng:80.2707 + (Math.random()-.5)*.04 });
  logHistory("Vehicle registered", `${plate} (${type})`);
  saveState(); closeDialog(); render(); toast("Vehicle added successfully.");
});

document.getElementById("simulateAlert").addEventListener("click", () => {
  const vehicle = state.vehicles.find(v => v.id === document.getElementById("eventVehicle").value);
  if (vehicle) addAlert(vehicle, document.getElementById("eventType").value);
});
document.getElementById("moveVehicle").addEventListener("click", simulateMovement);
document.getElementById("mapVehicle").addEventListener("change", updateMap);
document.getElementById("searchInput").addEventListener("input", render);
document.getElementById("typeFilter").addEventListener("change", render);
document.getElementById("clearHistory").addEventListener("click", () => {
  if (!confirm("Clear the demo activity history?")) return;
  state.history = []; saveState(); renderHistory(); toast("Demo history cleared.");
});

// Mark a confirmed demo vehicle as recovered from its vehicle row.
document.getElementById("vehicleRows").addEventListener("click", event => {
  const row = event.target.closest("tr");
  if (!row) return;
  const plateCell = row.children[1];
  const plate = plateCell?.textContent;
  const vehicle = state.vehicles.find(v => v.plate === plate);
  if (vehicle && vehicle.status === "STOLEN" && event.target.matches("[data-track]")) {
    // Location viewing remains available; recovery is handled by the status control below.
  }
});
function addRecoveryControls() {
  // Recovery button is added to confirmed stolen vehicle rows.
  document.querySelectorAll("#vehicleRows tr").forEach(row => {
    const plate = row.children[1]?.textContent;
    const vehicle = state.vehicles.find(v => v.plate === plate);
    if (vehicle && vehicle.status === "STOLEN") {
      const cell = row.children[4];
      if (!cell.querySelector("[data-recover]")) {
        const btn = document.createElement("button");
        btn.className = "row-btn"; btn.textContent = "Mark recovered"; btn.dataset.recover = vehicle.id;
        btn.addEventListener("click", () => {
          vehicle.status = "RECOVERED";
          logHistory("Vehicle marked recovered", vehicle.plate);
          saveState(); render(); toast("Demo vehicle marked recovered.");
        });
        cell.appendChild(btn);
      }
    }
  });
}
const originalRender = render;
render = function() { originalRender(); addRecoveryControls(); };

initMap();
render();
