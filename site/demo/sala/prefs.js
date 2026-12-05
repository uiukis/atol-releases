// Configurações do mundo, guardadas só neste navegador, e o painel que as muda.
window.AtolPrefs = (() => {
  const KEY = "atol-config";
  const defaults = { sound: false, volume: .8, follow: true, stroll: true, pet: true, names: true, legend: true, gravity: "normal", petName: "", petSpecies: "", petColor: "", hidden: [], off: [] };
  const listeners = new Set();
  let values = { ...defaults };
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || localStorage.getItem("turno-config") || "{}");
    for (const key of Object.keys(defaults)) if (typeof saved[key] === typeof defaults[key]) values[key] = saved[key];
  } catch { /* sem armazenamento: segue o padrão */ }

  const apply = () => {
    document.body.toggleAttribute("data-no-names", !values.names);
    document.body.toggleAttribute("data-no-legend", !values.legend);
  };
  function set(key, value) {
    values = { ...values, [key]: value };
    try { localStorage.setItem(KEY, JSON.stringify(values)); } catch { /* tudo bem */ }
    apply();
    for (const listener of listeners) listener(key, value);
  }

  /* ---------- o painel ---------- */
  let panel = null;
  const make = (tag, content, extra = {}) => {
    const node = Object.assign(document.createElement(tag), extra);
    if (content) node.textContent = content;
    return node;
  };
  function row(label, control) {
    const line = make("label", "");
    line.append(make("span", label), control);
    return line;
  }
  const check = (label, key) => {
    const input = make("input", "", { type: "checkbox", checked: values[key] });
    input.addEventListener("change", () => set(key, input.checked));
    return row(label, input);
  };
  const choice = (label, options, current, change) => {
    const select = make("select", "");
    for (const [value, name] of options) select.append(make("option", name, { value }));
    select.value = current;
    select.addEventListener("change", () => change(select.value));
    return row(label, select);
  };
  const group = (title, ...rows) => {
    const field = make("fieldset", "");
    field.append(make("legend", title), ...rows);
    return field;
  };

  function content() {
    const weather = window.AtolWeather;
    const volume = make("input", "", { type: "range", min: 0, max: 1, step: .05, value: values.volume });
    volume.addEventListener("input", () => set("volume", Number(volume.value)));
    const name = make("input", "", { type: "text", maxLength: 24, value: values.petName, placeholder: "Pingo" });
    name.addEventListener("change", () => set("petName", name.value.trim()));
    const color = make("input", "", { type: "color", value: values.petColor || "#bf825d" });
    color.addEventListener("change", () => set("petColor", color.value));
    // mexer na hora ou na chuva passa o clima para o manual: o painel acompanha
    const mode = choice("Modo", [["random", "Aleatório"], ["real", "Real (usa sua localização)"], ["manual", "Manual"]], weather.state.mode, (value) => { weather.setMode(value); fill(); });
    const time = choice("Hora", [["day", "Dia"], ["dusk", "Tarde"], ["night", "Noite"]], weather.state.time, (value) => { weather.setTime(value); fill(); });
    const rain = choice("Chuva", [["no", "Sem chuva"], ["yes", "Chovendo"]], weather.state.rain ? "yes" : "no", (value) => { weather.setRain(value === "yes"); fill(); });
    const hidden = make("button", values.hidden.length ? `Mostrar ${values.hidden.length === 1 ? "a ilha escondida" : `as ${values.hidden.length} ilhas escondidas`}` : "Nenhuma ilha escondida", { type: "button", disabled: !values.hidden.length });
    hidden.addEventListener("click", () => { set("hidden", []); fill(); });
    const reset = make("button", "Restaurar o padrão", { type: "button" });
    reset.addEventListener("click", () => { for (const [key, value] of Object.entries(defaults)) set(key, value); weather.setMode("random"); fill(); });
    const link = make("button", "Claude Code, Codex e Cursor…", { type: "button" });
    link.addEventListener("click", () => { panel.close(); window.AtolConnections.open(); });
    return [
      group("Conexões", link),
      group("Som", check("Som e música", "sound"), row("Volume", volume)),
      group("Clima", mode, time, rain),
      group("Salas", check("Bonecos passeiam e usam os objetos", "stroll"), check("Seguir o Chat quando ele muda de andar", "follow"), check("Nomes em cima dos bonecos", "names"),
        choice("Gravidade", [["lua", "Lua"], ["normal", "Normal"], ["pesada", "Pesada"]], values.gravity, (value) => set("gravity", value))),
      group("Bichinho", check("Mostrar o bichinho", "pet"), row("Nome", name),
        choice("Espécie", [["", "Padrão"], ["cat", "Gato"], ["dog", "Cachorro"], ["rabbit", "Coelho"]], values.petSpecies, (value) => set("petSpecies", value)), row("Cor", color)),
      group("Mundo", check("Legenda das cores", "legend"), hidden),
      make("p", "Botão direito: ações do que estiver embaixo do ponteiro. Teclas: C configurações · M som · Q e E giram · Esc volta."),
      reset,
    ];
  }
  const fill = () => {
    const body = panel?.querySelector(".body");
    if (!body) return;
    const top = body.scrollTop;
    body.replaceChildren(...content());
    body.scrollTop = top;
  };
  function open() {
    if (!panel) {
      panel = make("dialog", "", { className: "prefs" });
      panel.setAttribute("aria-label", "Configurações");
      const head = make("header", "");
      const close = make("button", "×", { type: "button" });
      close.setAttribute("aria-label", "Fechar");
      close.addEventListener("click", () => panel.close());
      head.append(make("h2", "Configurações"), close);
      panel.append(head, make("div", "", { className: "body" }));
      panel.addEventListener("click", (event) => { if (event.target === panel) panel.close(); });
      // as teclas de dentro do painel não mexem no mundo
      panel.addEventListener("keydown", (event) => event.stopPropagation());
      document.body.append(panel);
    }
    fill();
    if (!panel.open) panel.showModal();
  }

  apply();
  return {
    get: (key) => values[key],
    set,
    watch: (listener) => listeners.add(listener),
    open,
    get isOpen() { return Boolean(panel?.open); },
  };
})();
