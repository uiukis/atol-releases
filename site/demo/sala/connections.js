// Tela de conexões: o que o Atol consegue ler de cada ferramenta e o que falta ajustar.
window.AtolConnections = (() => {
  const make = (tag, content, extra = {}) => {
    const node = Object.assign(document.createElement(tag), extra);
    if (content) node.textContent = content;
    return node;
  };
  let panel = null, body = null;

  function row(check) {
    const line = make("div", "", { className: "check" + (check.ok ? "" : " missing") });
    const copy = make("div", "");
    copy.append(make("strong", check.title), make("span", check.detail));
    if (check.command) {
      const code = make("code", check.command);
      const button = make("button", "Copiar o comando", { type: "button" });
      button.addEventListener("click", () => navigator.clipboard?.writeText(check.command).then(() => { button.textContent = "Copiado: cole no terminal"; }, () => { button.textContent = "Selecione e copie acima"; }));
      copy.append(code, button);
    }
    line.append(window.AtolIcons.svg(check.ok ? "check" : "alert", 18), copy);
    return line;
  }
  function card(tool) {
    const prefs = window.AtolPrefs;
    const box = make("fieldset", "", { className: "tool " + tool.id });
    const missing = tool.checks.filter((check) => !check.ok).length;
    box.append(make("legend", `${tool.name} · ${missing ? `${missing} ${missing === 1 ? "ajuste" : "ajustes"}` : "tudo certo"}`), ...tool.checks.map(row));
    const show = make("input", "", { type: "checkbox", checked: !prefs.get("off").includes(tool.id) });
    show.addEventListener("change", () => prefs.set("off", show.checked ? prefs.get("off").filter((id) => id !== tool.id) : [...prefs.get("off"), tool.id]));
    const label = make("label", "");
    label.append(make("span", "Mostrar no mundo"), show);
    box.append(label);
    return box;
  }
  async function load() {
    body.replaceChildren(make("p", "Conferindo as ferramentas…"));
    try {
      const response = await fetch("/radar/setup");
      if (!response.ok) throw new Error();
      const { tools } = await response.json();
      const again = make("button", "Conferir de novo", { type: "button" });
      again.addEventListener("click", load);
      body.replaceChildren(...tools.map(card), again);
    } catch {
      body.replaceChildren(make("p", "Não consegui conferir. O Atol está rodando?"));
    }
  }
  function open() {
    if (!panel) {
      panel = make("dialog", "", { className: "prefs connections" });
      panel.setAttribute("aria-label", "Conexões");
      const head = make("header", "");
      const close = make("button", "×", { type: "button" });
      close.setAttribute("aria-label", "Fechar");
      close.addEventListener("click", () => panel.close());
      head.append(make("h2", "Conexões"), close);
      body = make("div", "", { className: "body" });
      panel.append(head, body);
      panel.addEventListener("click", (event) => { if (event.target === panel) panel.close(); });
      panel.addEventListener("keydown", (event) => event.stopPropagation());
      document.body.append(panel);
    }
    if (!panel.open) panel.showModal();
    load();
  }
  return { open, get isOpen() { return Boolean(panel?.open); } };
})();
