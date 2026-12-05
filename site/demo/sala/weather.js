// Hora e chuva do cenário, em três modos:
//   random  sorteados, mudando de tempos em tempos (padrão)
//   real    a hora e a chuva de onde você está (só se você escolher)
//   manual  o que você deixou nos botões
// No modo real a posição é arredondada (cerca de 10 km) e só vai para o Open-Meteo.
window.AtolWeather = (() => {
  const KEY = "atol-clima";
  const MODES = ["random", "real", "manual"];
  const LABELS = { random: "Aleatório", real: "Real", manual: "Manual" };
  const ICONS = { random: "dice", real: "pin", manual: "pencil" };
  const listeners = new Set();
  let state = { mode: "random", time: "day", rain: false, note: "" };
  let timer = null, place = null;
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || localStorage.getItem("turno-clima") || "{}");
    if (MODES.includes(saved.mode)) state = { ...state, ...saved, note: "" };
  } catch { /* sem armazenamento: segue o padrão */ }

  function emit(next) {
    state = { ...state, ...next };
    try { localStorage.setItem(KEY, JSON.stringify({ mode: state.mode, time: state.time, rain: state.rain })); } catch { /* tudo bem */ }
    for (const listener of listeners) listener(state);
  }
  const clockTime = () => { const hour = new Date().getHours(); return hour >= 6 && hour < 17 ? "day" : hour >= 17 && hour < 19 ? "dusk" : "night"; };

  function random() {
    const draw = Math.random();
    emit({ time: draw < .5 ? "day" : draw < .72 ? "dusk" : "night", rain: Math.random() < .22, note: "" });
    timer = setTimeout(random, (3 + Math.random() * 4) * 60_000);
  }

  const position = () => new Promise((resolve, reject) => {
    if (!navigator.geolocation) return reject(new Error("sem localização"));
    navigator.geolocation.getCurrentPosition(({ coords }) => resolve([coords.latitude.toFixed(1), coords.longitude.toFixed(1)]), reject, { timeout: 15_000, maximumAge: 3_600_000 });
  });
  async function real() {
    try {
      place ??= await position();
      const response = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${place[0]}&longitude=${place[1]}&current=weather_code,is_day`);
      if (!response.ok) throw new Error("serviço fora");
      const { current } = await response.json();
      if (state.mode !== "real") return;
      const code = current.weather_code;
      const time = clockTime() === "dusk" ? "dusk" : current.is_day ? "day" : "night";
      emit({ time, rain: (code >= 51 && code <= 67) || (code >= 80 && code <= 82) || code >= 95, note: "Clima de onde você está." });
    } catch {
      if (state.mode !== "real") return;
      // sem permissão ou sem rede: ao menos a hora é a sua
      emit({ time: clockTime(), rain: false, note: "Não consegui o clima. Usando só o seu relógio." });
    }
    timer = setTimeout(real, 15 * 60_000);
  }

  function start() {
    clearTimeout(timer);
    if (state.mode === "random") random();
    else if (state.mode === "real") { emit({ time: clockTime(), note: "Buscando o clima…" }); real(); }
    else emit({ note: "" });
  }
  return {
    get state() { return state; },
    get label() { return LABELS[state.mode]; },
    get icon() { return ICONS[state.mode]; },
    // chama já com o estado atual e a cada mudança
    watch(listener) { listeners.add(listener); listener(state); },
    nextMode() { state.mode = MODES[(MODES.indexOf(state.mode) + 1) % MODES.length]; start(); },
    setTime(time) { clearTimeout(timer); emit({ mode: "manual", time, note: "" }); },
    toggleRain() { clearTimeout(timer); emit({ mode: "manual", rain: !state.rain, note: "" }); },
    setRain(rain) { clearTimeout(timer); emit({ mode: "manual", rain, note: "" }); },
    setMode(mode) { if (!MODES.includes(mode)) return; state.mode = mode; start(); },
    start,
  };
})();
