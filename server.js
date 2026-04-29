const http = require("http");
const fs = require("fs");
const path = require("path");

const PORT = Number(process.env.PORT || 3000);
const PUBLIC_DIR = path.join(__dirname, "public");

const emissionFactorsKgPerKm = {
  plane: 0.255,
  car_gasoline: 0.192,
  car_electric: 0.053,
  bus: 0.089,
  train: 0.041,
  bike: 0
};

const labels = {
  plane: "Aviao",
  car_gasoline: "Carro a gasolina",
  car_electric: "Carro eletrico",
  bus: "Onibus",
  train: "Trem",
  bike: "Bicicleta"
};

const accommodationFactorsKgPerNight = {
  none: 0,
  hostel: 6,
  hotel_standard: 14,
  hotel_luxury: 28,
  camping: 2
};

const mimeTypes = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg"
};

function sendJson(res, statusCode, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(statusCode, {
    "Content-Type": "application/json; charset=utf-8",
    "Content-Length": Buffer.byteLength(body)
  });
  res.end(body);
}

function readRequestBody(req) {
  return new Promise((resolve, reject) => {
    let body = "";

    req.on("data", (chunk) => {
      body += chunk;
      if (body.length > 1_000_000) {
        reject(new Error("Payload muito grande."));
        req.destroy();
      }
    });

    req.on("end", () => resolve(body));
    req.on("error", reject);
  });
}

function toPositiveNumber(value, fallback = 0) {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : fallback;
}

function buildRecommendations({ transport, distanceKm, totalEmissionsKg, accommodationNights }) {
  const recommendations = [];

  if (transport === "plane" && distanceKm < 900) {
    recommendations.push("Para distancias abaixo de 900 km, compare trem ou onibus: a reducao pode ser grande.");
  }

  if (transport === "car_gasoline") {
    recommendations.push("Dividir o carro com mais pessoas reduz o impacto por passageiro.");
  }

  if (transport !== "train" && transport !== "bike") {
    recommendations.push("Escolha rotas diretas e evite deslocamentos extras no destino.");
  }

  if (accommodationNights > 0) {
    recommendations.push("Prefira hospedagens com energia renovavel, reuso de agua e troca de toalhas sob demanda.");
  }

  if (totalEmissionsKg > 250) {
    recommendations.push("Considere compensacao certificada de carbono para a parte que nao puder evitar.");
  }

  if (recommendations.length === 0) {
    recommendations.push("Sua escolha ja esta entre as alternativas de menor impacto. Mantenha bagagem leve e consumo consciente.");
  }

  return recommendations;
}

function calculateImpact(input) {
  const transport = emissionFactorsKgPerKm[input.transport] !== undefined ? input.transport : "bus";
  const distanceKm = toPositiveNumber(input.distanceKm);
  const passengers = Math.max(1, Math.round(toPositiveNumber(input.passengers, 1)));
  const roundTrip = Boolean(input.roundTrip);
  const accommodation = accommodationFactorsKgPerNight[input.accommodation] !== undefined ? input.accommodation : "none";
  const accommodationNights = Math.round(toPositiveNumber(input.accommodationNights));

  const totalDistanceKm = roundTrip ? distanceKm * 2 : distanceKm;
  const transportEmissionsKg = (totalDistanceKm * emissionFactorsKgPerKm[transport]) / passengers;
  const accommodationEmissionsKg = accommodationNights * accommodationFactorsKgPerNight[accommodation];
  const totalEmissionsKg = transportEmissionsKg + accommodationEmissionsKg;
  const treesEquivalent = totalEmissionsKg / 21.77;
  const smartphoneCharges = totalEmissionsKg / 0.00822;

  const alternatives = Object.entries(emissionFactorsKgPerKm)
    .map(([key, factor]) => ({
      id: key,
      label: labels[key],
      emissionsKg: Number(((totalDistanceKm * factor) / passengers + accommodationEmissionsKg).toFixed(1))
    }))
    .sort((a, b) => a.emissionsKg - b.emissionsKg);

  return {
    input: {
      transport,
      distanceKm,
      passengers,
      roundTrip,
      accommodation,
      accommodationNights,
      totalDistanceKm
    },
    result: {
      transportLabel: labels[transport],
      transportEmissionsKg: Number(transportEmissionsKg.toFixed(1)),
      accommodationEmissionsKg: Number(accommodationEmissionsKg.toFixed(1)),
      totalEmissionsKg: Number(totalEmissionsKg.toFixed(1)),
      treesEquivalent: Number(treesEquivalent.toFixed(1)),
      smartphoneCharges: Math.round(smartphoneCharges),
      alternatives,
      recommendations: buildRecommendations({ transport, distanceKm, totalEmissionsKg, accommodationNights })
    }
  };
}

function serveStaticFile(req, res) {
  const urlPath = decodeURIComponent(new URL(req.url, `http://${req.headers.host}`).pathname);
  const safePath = urlPath === "/" ? "/index.html" : urlPath;
  const filePath = path.normalize(path.join(PUBLIC_DIR, safePath));

  if (!filePath.startsWith(PUBLIC_DIR)) {
    res.writeHead(403);
    res.end("Forbidden");
    return;
  }

  fs.readFile(filePath, (error, data) => {
    if (error) {
      res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
      res.end("Arquivo nao encontrado.");
      return;
    }

    const extension = path.extname(filePath).toLowerCase();
    res.writeHead(200, {
      "Content-Type": mimeTypes[extension] || "application/octet-stream"
    });
    res.end(data);
  });
}

const server = http.createServer(async (req, res) => {
  const { pathname } = new URL(req.url, `http://${req.headers.host}`);

  if (pathname === "/api/health") {
    sendJson(res, 200, { status: "ok", service: "ecotrip" });
    return;
  }

  if (pathname === "/api/calculate" && req.method === "POST") {
    try {
      const body = await readRequestBody(req);
      const payload = body ? JSON.parse(body) : {};
      sendJson(res, 200, calculateImpact(payload));
    } catch (error) {
      sendJson(res, 400, { error: error.message || "Nao foi possivel calcular o impacto." });
    }
    return;
  }

  if (req.method === "GET") {
    serveStaticFile(req, res);
    return;
  }

  sendJson(res, 405, { error: "Metodo nao permitido." });
});

server.listen(PORT, () => {
  console.log(`EcoTrip rodando em http://localhost:${PORT}`);
});
