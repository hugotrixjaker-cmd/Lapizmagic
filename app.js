const SERVICE_UUID = "4fafc201-1fb5-459e-8fcc-c5c9c331914b";
const CHAR_UUID = "beb5483e-36e1-4688-b7f5-ea07361b26a8";

const state = {
  device: null,
  server: null,
  characteristic: null,
  chunks: [],
  totalChunks: 0,
  receiving: false,
};

const el = {
  answer: document.querySelector("#answer"),
  status: document.querySelector("#status"),
  connectionState: document.querySelector("#connectionState"),
  connectBtn: document.querySelector("#connectBtn"),
  disconnectBtn: document.querySelector("#disconnectBtn"),
  progress: document.querySelector("#progress"),
  progressText: document.querySelector("#progressText"),
  apiKey: document.querySelector("#apiKey"),
  model: document.querySelector("#model"),
  endpoint: document.querySelector("#endpoint"),
  rememberKey: document.querySelector("#rememberKey"),
  clearKeyBtn: document.querySelector("#clearKeyBtn"),
};

const savedKey = localStorage.getItem("lapizia_api_key");
if (savedKey) {
  el.apiKey.value = savedKey;
  el.rememberKey.checked = true;
}

if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("sw.js").catch(() => {});
}

function setStatus(message) {
  el.status.textContent = message;
}

function setConnection(message) {
  el.connectionState.textContent = message;
}

function updateProgress() {
  if (!state.receiving || state.totalChunks <= 0) {
    el.progress.value = 0;
    el.progress.max = 1;
    el.progressText.textContent = "Esperando imagen";
    return;
  }

  el.progress.max = state.totalChunks;
  el.progress.value = state.chunks.length;
  el.progressText.textContent = `${state.chunks.length}/${state.totalChunks} chunks`;
}

function requireWebBluetooth() {
  if (!navigator.bluetooth) {
    throw new Error("Este navegador no soporta Web Bluetooth. Usa Chrome o Edge en Android con HTTPS.");
  }
}

async function connectPen() {
  requireWebBluetooth();
  setStatus("Buscando LapizIA...");

  state.device = await navigator.bluetooth.requestDevice({
    filters: [{ name: "LapizIA" }],
    optionalServices: [SERVICE_UUID],
  });

  state.device.addEventListener("gattserverdisconnected", onDisconnected);

  setStatus("Conectando por BLE...");
  state.server = await state.device.gatt.connect();
  const service = await state.server.getPrimaryService(SERVICE_UUID);
  state.characteristic = await service.getCharacteristic(CHAR_UUID);
  await state.characteristic.startNotifications();
  state.characteristic.addEventListener("characteristicvaluechanged", onBleMessage);

  setConnection("LapizIA conectado");
  setStatus("Conectado. Presiona el boton fisico del ESP32 para capturar.");
  el.connectBtn.disabled = true;
  el.disconnectBtn.disabled = false;
}

function disconnectPen() {
  if (state.device?.gatt?.connected) {
    state.device.gatt.disconnect();
  }
  onDisconnected();
}

function onDisconnected() {
  setConnection("Sin conectar");
  setStatus("Lapiz desconectado.");
  el.connectBtn.disabled = false;
  el.disconnectBtn.disabled = true;
  state.characteristic = null;
  state.server = null;
  state.receiving = false;
  updateProgress();
}

function onBleMessage(event) {
  const value = new TextDecoder("utf-8").decode(event.target.value);

  if (value.startsWith("START:")) {
    state.chunks = [];
    state.totalChunks = Number(value.slice(6)) || 0;
    state.receiving = true;
    el.answer.textContent = "?";
    setStatus("Recibiendo imagen...");
    updateProgress();
    return;
  }

  if (value === "END") {
    state.receiving = false;
    updateProgress();
    const imageBase64 = state.chunks.join("");
    setStatus("Imagen recibida. Consultando IA...");
    askOpenAI(imageBase64).catch((error) => {
      setStatus(`Error: ${error.message}`);
    });
    return;
  }

  if (state.receiving) {
    state.chunks.push(value);
    updateProgress();
  }
}

async function askOpenAI(imageBase64) {
  const apiKey = el.apiKey.value.trim();
  if (!apiKey) {
    setStatus("Pega tu API key antes de consultar.");
    return;
  }

  if (el.rememberKey.checked) {
    localStorage.setItem("lapizia_api_key", apiKey);
  } else {
    localStorage.removeItem("lapizia_api_key");
  }

  const body = {
    model: el.model.value,
    max_tokens: 8,
    messages: [
      {
        role: "user",
        content: [
          {
            type: "image_url",
            image_url: {
              url: `data:image/jpeg;base64,${imageBase64}`,
              detail: "low",
            },
          },
          {
            type: "text",
            text: "Responde SOLO con una letra mayuscula: A, B, C o D. No expliques.",
          },
        ],
      },
    ],
  };

  const response = await fetch(el.endpoint.value.trim(), {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });

  const text = await response.text();
  if (!response.ok) {
    throw new Error(`OpenAI HTTP ${response.status}: ${text.slice(0, 140)}`);
  }

  const data = JSON.parse(text);
  const content = data?.choices?.[0]?.message?.content ?? "";
  const answer = extractAnswer(content);

  if (!answer) {
    throw new Error("La respuesta no contiene A, B, C o D.");
  }

  await showAndSendAnswer(answer);
}

function extractAnswer(text) {
  const match = String(text).toUpperCase().match(/[ABCD]/);
  return match ? match[0] : "";
}

async function showAndSendAnswer(answer) {
  el.answer.textContent = answer;
  setStatus(`Respuesta recibida: ${answer}`);

  if (state.characteristic) {
    await state.characteristic.writeValueWithoutResponse(new TextEncoder().encode(`ANS:${answer}`));
  }
}

el.connectBtn.addEventListener("click", () => {
  connectPen().catch((error) => setStatus(`Error BLE: ${error.message}`));
});

el.disconnectBtn.addEventListener("click", disconnectPen);

document.querySelectorAll(".test-answer").forEach((button) => {
  button.addEventListener("click", () => {
    showAndSendAnswer(button.dataset.answer).catch((error) => setStatus(`Error OLED: ${error.message}`));
  });
});

el.clearKeyBtn.addEventListener("click", () => {
  localStorage.removeItem("lapizia_api_key");
  el.apiKey.value = "";
  el.rememberKey.checked = false;
  setStatus("Clave borrada de este navegador.");
});
