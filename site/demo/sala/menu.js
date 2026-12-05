// Menu do botão direito: um só para o mundo, a cidade e as salas.
// Recebe um título e uma lista de { label, icon, run, hint, off, danger }; "-" separa.
window.AtolMenu = (() => {
  let box = null, before = null;

  function close(restore = false) {
    if (!box) return false;
    box.remove();
    box = null;
    if (restore) before?.focus?.();
    return true;
  }

  function open(event, title, items) {
    event.preventDefault();
    close();
    window.AtolTip?.close();
    before = document.activeElement;
    box = document.createElement("div");
    box.className = "menu";
    box.setAttribute("role", "menu");
    box.setAttribute("aria-label", title);
    const head = document.createElement("p");
    head.textContent = title;
    box.append(head);
    for (const item of items.filter(Boolean)) {
      if (item === "-") { box.append(document.createElement("hr")); continue; }
      const button = document.createElement("button");
      button.type = "button";
      button.setAttribute("role", "menuitem");
      button.disabled = Boolean(item.off);
      if (item.danger) button.dataset.danger = "";
      // a ficha do ícone existe sempre: com ou sem desenho, os textos ficam na mesma coluna
      const tile = document.createElement("i");
      if (item.icon) tile.append(window.AtolIcons.svg(item.icon));
      const label = document.createElement("span");
      label.textContent = item.label;
      button.append(tile, label);
      if (item.hint) {
        const hint = document.createElement("small");
        hint.textContent = item.hint;
        button.append(hint);
      }
      button.addEventListener("click", () => { close(); item.run(); });
      // o ponteiro leva o foco junto: nunca ficam dois itens acesos
      button.addEventListener("pointerenter", () => button.focus({ preventScroll: true }));
      button.style.setProperty("--n", box.children.length);
      box.append(button);
    }
    document.body.append(box);
    // pela tecla de menu não há ponteiro: abre junto do que estava em foco
    const anchor = event.clientX || event.clientY ? { x: event.clientX, y: event.clientY } : (({ left, top }) => ({ x: left, y: top }))(event.target.getBoundingClientRect());
    // offsetWidth ignora a escala da animação de abertura
    const width = box.offsetWidth, height = box.offsetHeight;
    const left = Math.max(8, Math.min(anchor.x, innerWidth - width - 8)), top = Math.max(8, Math.min(anchor.y, innerHeight - height - 8));
    box.style.left = left + "px";
    box.style.top = top + "px";
    // abre saindo do ponteiro, mesmo quando teve de se afastar da borda
    box.style.transformOrigin = `${anchor.x - left}px ${anchor.y - top}px`;
    box.querySelector("button:not(:disabled)")?.focus({ preventScroll: true });
  }

  addEventListener("pointerdown", (event) => { if (box && !box.contains(event.target)) close(); }, true);
  addEventListener("wheel", (event) => { if (box && !box.contains(event.target)) close(); }, { capture: true, passive: true });
  addEventListener("resize", () => close());
  addEventListener("blur", () => close());
  // enquanto o menu está aberto, o teclado é dele
  addEventListener("keydown", (event) => {
    if (!box) return;
    if (event.key === "Tab") return close();
    event.stopImmediatePropagation();
    if (event.key === "Escape") return close(true);
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    event.preventDefault();
    const buttons = [...box.querySelectorAll("button:not(:disabled)")];
    const next = (buttons.indexOf(document.activeElement) + (event.key === "ArrowDown" ? 1 : -1) + buttons.length) % buttons.length;
    buttons[next]?.focus();
  }, true);

  return { open, close, get visible() { return Boolean(box); } };
})();
