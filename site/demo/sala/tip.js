// O balão do Atol, o mesmo do Turno: nome em cima, o detalhe embaixo, borda na cor do botão
// e a seta apontando para ele. É um só para a tela toda, preso ao body: os botões podem ser
// redesenhados ou cortar o texto sem levar o balão junto.
window.AtolTip = (() => {
  const FROM = { left: { x: 18 }, right: { x: -18 }, bottom: { y: -16 }, top: { y: 14 } };
  const hints = new WeakMap();
  const calm = matchMedia("(prefers-reduced-motion: reduce)"), small = matchMedia("(max-width: 700px), (hover: none)");
  let bubble = null, owner = null, playing = null, tabbing = false;
  // foco devolvido por clique ou por um diálogo que fechou não abre balão: só quem anda de Tab
  addEventListener("keydown", (event) => { tabbing = event.key === "Tab"; }, true);
  addEventListener("pointerdown", () => { tabbing = false; }, true);

  // "name" e "detail" podem ser funções, para o botão que muda de estado
  function hint(button, name, detail = "", side = "top", color = "") {
    hints.set(button, { name, detail, side, color });
    button.dataset.tip = "";
    button.removeAttribute("title");
    if (!button.textContent.trim() && !button.hasAttribute("aria-label") && typeof name === "string") button.setAttribute("aria-label", name);
    return button;
  }
  function close() {
    if (!owner) return;
    owner = null;
    if (playing) playing.reverse(); else bubble.style.opacity = 0;
  }
  const read = (value) => (typeof value === "function" ? value() : value);
  function open(button) {
    const entry = hints.get(button);
    if (!entry || button === owner || small.matches) return;
    if (!bubble) {
      bubble = Object.assign(document.createElement("div"), { className: "tip" });
      bubble.setAttribute("role", "tooltip");
      document.body.append(bubble);
    }
    owner = button;
    playing?.kill();
    window.gsap?.set(bubble, { clearProps: "transform,opacity" });
    const title = Object.assign(document.createElement("b"), { textContent: read(entry.name) });
    const detail = read(entry.detail);
    bubble.replaceChildren(title, ...(detail ? [Object.assign(document.createElement("small"), { textContent: detail })] : []));
    bubble.dataset.side = entry.side;
    bubble.style.setProperty("--c", entry.color || getComputedStyle(button).getPropertyValue("--c").trim() || "#ffb27a");
    // mede sem transformação e prende dentro da tela; a ponta continua apontando para o botão
    const at = button.getBoundingClientRect(), width = bubble.offsetWidth, height = bubble.offsetHeight, gap = 14;
    const cx = at.x + at.width / 2, cy = at.y + at.height / 2, side = entry.side;
    const x = side === "left" ? at.left - gap - width : side === "right" ? at.right + gap : Math.min(innerWidth - width - 8, Math.max(8, cx - width / 2));
    const y = side === "top" ? at.top - gap - height : side === "bottom" ? at.bottom + gap : cy - height / 2;
    Object.assign(bubble.style, { left: `${x}px`, top: `${y}px` });
    bubble.style.setProperty("--ax", `${cx - x}px`);
    bubble.style.transformOrigin = { left: "100% 50%", right: "0 50%", bottom: `${cx - x}px 0`, top: `${cx - x}px 100%` }[side];
    if (calm.matches || !window.gsap) { playing = null; bubble.style.opacity = 1; return; }
    playing = window.gsap.timeline({ paused: true })
      .fromTo(bubble, { opacity: 0, scale: .7, ...FROM[side] }, { opacity: 1, x: 0, y: 0, scale: 1, duration: .34, ease: "back.out(2.2)" }, 0)
      .fromTo(bubble.querySelectorAll("b, small"), { opacity: 0, x: 10 }, { opacity: 1, x: 0, duration: .26, ease: "power2.out", stagger: .05 }, .08);
    playing.play();
  }

  addEventListener("pointerover", (event) => {
    if (event.pointerType === "touch") return;
    const button = event.target.closest?.("[data-tip]");
    if (button) open(button); else close();
  });
  document.documentElement.addEventListener("pointerleave", close);
  addEventListener("focusin", (event) => { if (tabbing && event.target.matches?.("[data-tip]:focus-visible")) open(event.target); });
  addEventListener("focusout", close);
  addEventListener("pointerdown", close, true);
  addEventListener("keydown", close, true);
  // o botão foi redesenhado ou escondido: o balão vai embora junto
  setInterval(() => { if (owner && (!owner.isConnected || !owner.offsetParent)) close(); }, 250);

  return { hint, close };
})();
