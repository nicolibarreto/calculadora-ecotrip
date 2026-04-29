const form = document.querySelector("#trip-form");
const totalEmissions = document.querySelector("#totalEmissions");
const transportEmissions = document.querySelector("#transportEmissions");
const accommodationEmissions = document.querySelector("#accommodationEmissions");
const treesEquivalent = document.querySelector("#treesEquivalent");
const alternatives = document.querySelector("#alternatives");
const recommendations = document.querySelector("#recommendations");
const distanceSummary = document.querySelector("#distanceSummary");

function formToPayload() {
  const data = new FormData(form);

  return {
    distanceKm: Number(data.get("distanceKm")),
    passengers: Number(data.get("passengers")),
    transport: data.get("transport"),
    accommodation: data.get("accommodation"),
    accommodationNights: Number(data.get("accommodationNights")),
    roundTrip: data.get("roundTrip") === "on"
  };
}

function formatKg(value) {
  return `${Number(value).toLocaleString("pt-BR")} kg`;
}

function renderBars(items) {
  const max = Math.max(...items.map((item) => item.emissionsKg), 1);

  alternatives.innerHTML = items
    .map((item) => {
      const width = Math.max(2, (item.emissionsKg / max) * 100);
      return `
        <div class="bar-row">
          <span class="bar-label">${item.label}</span>
          <span class="bar-track" aria-hidden="true">
            <span class="bar-fill" style="width: ${width}%"></span>
          </span>
          <span class="bar-value">${formatKg(item.emissionsKg)}</span>
        </div>
      `;
    })
    .join("");
}

function renderRecommendations(items) {
  recommendations.innerHTML = items.map((item) => `<li>${item}</li>`).join("");
}

async function calculate() {
  const response = await fetch("/api/calculate", {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify(formToPayload())
  });

  if (!response.ok) {
    throw new Error("Falha ao calcular o impacto.");
  }

  const data = await response.json();
  const { input, result } = data;

  totalEmissions.textContent = formatKg(result.totalEmissionsKg);
  transportEmissions.textContent = formatKg(result.transportEmissionsKg);
  accommodationEmissions.textContent = formatKg(result.accommodationEmissionsKg);
  treesEquivalent.textContent = result.treesEquivalent.toLocaleString("pt-BR");
  distanceSummary.textContent = `${input.totalDistanceKm.toLocaleString("pt-BR")} km no total`;

  renderBars(result.alternatives);
  renderRecommendations(result.recommendations);
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const button = form.querySelector("button");
  button.disabled = true;
  button.textContent = "Calculando...";

  try {
    await calculate();
  } catch (error) {
    recommendations.innerHTML = `<li>${error.message}</li>`;
  } finally {
    button.disabled = false;
    button.textContent = "Calcular impacto";
  }
});

form.addEventListener("input", () => {
  calculate().catch(() => {});
});

calculate().catch(() => {});
