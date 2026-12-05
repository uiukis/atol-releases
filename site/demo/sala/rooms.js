// As salas de um prédio, em isométrico. Cada sala é um setor de trabalho, com os
// objetos que os bonecos usam. Aqui só se desenha; quem anima é life.js e show.js.
window.AtolWorld = (() => {
  const NS = "http://www.w3.org/2000/svg";
  const U = 36, H = 18, W = 14, D = 12;
  const CENTER = [790, 500];

  // o ângulo gira a sala em torno do próprio centro; em 0 é igual ao app
  let angle = 0, cos = 1, sin = 0;
  const turn = (value) => { angle = value; cos = Math.cos(value); sin = Math.sin(value); };
  const spin = (a, b) => [a * cos - b * sin, a * sin + b * cos];
  const view = (x, y) => spin(x - W / 2, y - D / 2);
  // um lado aparece quando a direção dele aponta para a câmera
  const facing = (nx, ny) => { const [a, b] = spin(nx, ny); return a + b > .001; };
  const iso = (x, y, z = 0) => { const [a, b] = view(x, y); return [CENTER[0] + (a - b) * U, CENTER[1] + (a + b) * H - z]; };
  const el = (tag, attrs = {}, parent) => {
    const node = document.createElementNS(NS, tag);
    for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
    parent?.append(node);
    return node;
  };
  const pts = (list) => list.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
  const poly = (parent, list, fill, extra = {}) => el("polygon", { points: pts(list), fill, ...extra }, parent);
  const shade = (hex, amount) => "#" + [1, 3, 5].map((i) => Math.max(0, Math.min(255, Math.round(parseInt(hex.slice(i, i + 2), 16) * amount))).toString(16).padStart(2, "0")).join("");
  function box(parent, x, y, w, d, z, h, color, extra) {
    const group = el("g", extra, parent);
    const corners = [[x, y], [x + w, y], [x + w, y + d], [x, y + d]];
    [[0, -1], [1, 0], [0, 1], [-1, 0]].forEach(([nx, ny], i) => {
      if (!facing(nx, ny)) return;
      const [a, b] = [corners[i], corners[(i + 1) % 4]];
      const [va, vb] = spin(nx, ny);
      poly(group, [iso(...a, z + h), iso(...b, z + h), iso(...b, z), iso(...a, z)], shade(color, .57 - (va - vb) * .09));
    });
    poly(group, corners.map((c) => iso(...c, z + h)), color);
    const [cx, cy] = view(x + w / 2, y + d / 2);
    group.dataset.z = z;
    group.dataset.depth = cx + cy;
    return group;
  }
  const onY = (g, x, w, z, h, fill, extra) => { const node = poly(g, [iso(x, 0, z + h), iso(x + w, 0, z + h), iso(x + w, 0, z), iso(x, 0, z)], fill, extra); node.dataset.side = "y0"; return node; };
  const onX = (g, y, d, z, h, fill, extra) => { const node = poly(g, [iso(0, y, z + h), iso(0, y + d, z + h), iso(0, y + d, z), iso(0, y, z)], fill, extra); node.dataset.side = "x0"; return node; };
  const disc = (g, x, y, z, rx, ry, fill, extra = {}) => { const [cx, cy] = iso(x, y, z); const node = el("ellipse", { cx, cy, rx, ry, fill, ...extra }, g); if (y === 0) node.dataset.side = "y0"; else if (x === 0) node.dataset.side = "x0"; return node; };

  /* ---------- peças comuns ---------- */
  // um objeto 2D em pé num ponto do chão (ou em cima de um móvel, a "z" de altura)
  const stand = (g, name, x, y, px, z = 0, extra) => {
    const [cx, cy] = iso(x, y, z);
    return window.AtolSprites.put(g, name, cx, cy + px * 1.5, px, extra);
  };
  const plant = (add, x, y, tall = 1) => add(x, y, .6, .6, (g) => {
    disc(g, x + .3, y + .3, 0, 18, 8, "#0b0616", { opacity: .25 });
    stand(g, "plant", x + .3, y + .3, 3.4 + tall, 0, { class: "sway" });
  });
  function desk(add, x, y, accent, n) {
    add(x, y, 2.1, .95, (g) => {
      for (const [lx, ly] of [[.1, .72], [1.85, .72]]) box(g, x + lx, y + ly, .14, .14, 0, 26, "#3c4260");
      box(g, x, y, 2.1, .95, 26, 7, "#b9876b");
      box(g, x + .55, y + .18, .1, .1, 33, 12, "#2b3049");
      box(g, x + .25, y + .14, 1.05, .12, 42, 34, "#2b3049");
     
      for (let i = 0; i < 3; i++)
      poly(g, [iso(x + .32, y + .27, 72), iso(x + 1.23, y + .27, 72), iso(x + 1.23, y + .27, 47), iso(x + .32, y + .27, 47)], "#131a2e", { class: "screen" });
      for (let i = 0; i < 3; i++) {
        const len = [.62, .4, .52][i];
        poly(g, [iso(x + .4, y + .28, 68 - i * 7), iso(x + .4 + len, y + .28, 68 - i * 7), iso(x + .4 + len, y + .28, 65 - i * 7), iso(x + .4, y + .28, 65 - i * 7)], accent, { class: "code-line", "data-desk": n });
      }
      box(g, x + .7, y + .62, .65, .24, 33, 3, "#e8d5c2");
      box(g, x + 1.6, y + .3, .2, .2, 33, 9, "#ff8fa3");
    });
    add(x + .65, y + 1.25, .75, .3, (g) => box(g, x + .65, y + 1.3, .75, .6, 10, 5, "#4e5f86"), false);
    add(x + .65, y + 1.93, .75, .14, (g) => box(g, x + .65, y + 1.93, .75, .14, 14, 28, "#465679"), false);
  }
  const sofa = (add, x, y, color = "#8f5f86") => {
    add(x, y, 2.8, .8, (g) => { box(g, x, y, 2.8, .8, 0, 16, color); box(g, x, y, 2.8, .22, 16, 22, shade(color, 1.1)); box(g, x, y, .28, 1.2, 0, 26, shade(color, 1.1)); box(g, x + 2.52, y, .28, 1.2, 0, 26, shade(color, 1.1)); });
    add(x + .3, y + .8, 2.2, .35, (g) => box(g, x + .3, y + .8, 2.2, .35, 0, 13, shade(color, 1.25)), false);
  };
  const screen = (add, y, z, w, accent, kind) => add(0, y, .15, w, (g) => {
    onX(g, y, w, z, 80, "#0d1226", { stroke: "#4b5274", "stroke-width": 3 });
    if (kind === "code") for (let i = 0; i < 9; i++) onX(g, y + .15 + (i % 3) * .1, Math.min(w - .5, 1 + ((i * 37) % 22) / 10), z + 66 - i * 7.6, 3.4, i % 3 ? accent : "#8ff0c4", { class: "scroll-line" });
    else if (kind === "checks") for (let i = 0; i < 12; i++) onX(g, y + .2 + (i % 4) * (w - .4) / 4, (w - .4) / 4 - .15, z + 12 + Math.floor(i / 4) * 22, 15, "#233052", { class: "check" });
    else for (let i = 0; i < 8; i++) onX(g, y + .2 + i * (w - .4) / 8, (w - .4) / 8 - .1, z + 10, 14 + ((i * 29) % 48), i % 3 ? accent : "#ffd36e", { class: "bar" });
  }, false);

  /* ---------- as salas ---------- */
  const rooms = [
    { id: "lobby", name: "Recepção", level: "T", accent: "#ffb27a", tint: "#3a2538", tiles: ["#5a3d4c", "#634454"],
      spots: [{ at: [4.6, 4.4], face: -1, back: 1, act: "greet" }, { at: [8.4, 1.5], face: 1, back: 1, act: "mail" }, { at: [3.4, 8.5], face: 1, act: "sofa", seat: .55 }, { at: [12.2, 2.4], face: 1, back: 1, act: "watch" }, { at: [8, 6.4], face: 1, act: "wait" }, { at: [9.3, 6.4], face: -1, act: "wait" }],
      build({ add, base, accent, rug }) {
        // boas-vindas diante do balcão, canto de espera e um tapete no meio para quem aguarda
        rug(3.2, 3.7, 3.2, 1.8, accent); rug(1.4, 6.2, 5.4, 3.2, "#b7a6ff"); rug(7, 5.2, 3.4, 2.6, "#86c8ff");
        add(3.4, 2.4, 2.8, 1, (g) => { box(g, 3.4, 2.4, 2.8, 1, 0, 34, "#8a5f6b"); box(g, 3.3, 2.3, 3, 1.2, 34, 7, "#d3ac90"); box(g, 4.2, 2.6, .9, .18, 41, 26, "#2b3049"); poly(g, [iso(4.27, 2.79, 63), iso(5.03, 2.79, 63), iso(5.03, 2.79, 46), iso(4.27, 2.79, 46)], "#86c8ff", { class: "screen" }); });
        onY(base, 7.2, 2.8, 18, 84, "#8a6040");
        for (let i = 0; i < 12; i++) onY(base, 7.4 + (i % 4) * .62, .5, 26 + Math.floor(i / 4) * 24, 18, "#fbe7c6", { class: "mail" });
        onY(base, 2.4, 4.4, 72, 48, "#241a33"); const [tx, ty] = iso(4.6, 0, 88); el("text", { x: 0, y: 0, fill: accent, "font-size": 25, "font-weight": 800, "text-anchor": "middle", "font-family": "ui-monospace, monospace", transform: (() => { const [ax, ay] = iso(0, 0), [bx, by] = iso(1, 0), length = Math.hypot(bx - ax, by - ay); return `matrix(${(bx - ax) / length} ${(by - ay) / length} 0 1 ${tx} ${ty})`; })(), "data-layout-ignore": "" }, base).textContent = "olá, atol";
        sofa(add, 2, 6.5);
        add(11.7, .4, 1.6, 1, (g) => { box(g, 11.7, .4, 1.6, 1, 0, 14, "#8a6040"); stand(g, "aquarium", 12.5, .9, 4.2, 18, { class: "fish" }); });
        add(.3, 3.4, .8, 1.2, (g) => { box(g, .3, 3.4, .8, 1.2, 0, 32, "#c8955f"); stand(g, "coffee", .7, 4, 3.2, 38); });
        plant(add, .4, .4, 1.4); plant(add, 12.9, 4, 1.6); plant(add, 12.9, 7.2, 1.2);
      } },
    { id: "code", name: "Código", level: 1, accent: "#86c8ff", tint: "#1d2342", tiles: ["#2c3157", "#323861"],
      spots: [0, 1, 2, 3, 4, 5].map((i) => ({ at: [[4.5, 7.7, 10.9][i % 3] + .02, i < 3 ? 2.62 : 6.22], face: 1, back: 1, act: "type", desk: i })).concat([{ at: [1.5, 8.3], face: -1, act: "coffee" }, { at: [1.4, 5.6], face: -1, back: 1, act: "draw" }]),
      build({ add, base, accent, rug }) {
        // o bloco das mesas e, na frente, o canto da pausa
        rug(3.2, .6, 9.4, 6.9, accent); rug(2.2, 8, 4.8, 3.2, "#ffb27a");
        [0, 1, 2, 3, 4, 5].forEach((i) => desk(add, [3.55, 6.75, 9.95][i % 3], i < 3 ? .9 : 4.5, accent, i));
        screen(add, 1.2, 40, 3, accent, "code");
        onX(base, 4.7, 2.4, 30, 76, "#fdf6ec"); el("polyline", { "shape-rendering": "crispEdges", "stroke-linecap": "square", class: "chalk", points: pts([iso(0, 5, 90), iso(0, 5.7, 90), iso(0, 5.7, 62), iso(0, 6.7, 72)]), fill: "none", stroke: "#4b7bd0", "stroke-width": 3, pathLength: 1, "stroke-dasharray": "1 1" }, base);
        add(.2, 7.6, .8, 1.4, (g) => { box(g, .2, 7.6, .8, 1.4, 0, 30, "#8a6a70"); stand(g, "coffee", .7, 8.3, 3.4, 34); for (let i = 0; i < 3; i++) disc(g, .8, 8.3, 78 + i * 4, 5, 5, "#fff", { class: "steam", opacity: 0 }); });
        for (let i = 0; i < 2; i++) add(12.7, .4 + i * 1.2, .9, 1, (g) => { box(g, 12.7, .4 + i * 1.2, .9, 1, 0, 84, "#47587c"); for (let r = 0; r < 6; r++) poly(g, [iso(13.61, .5 + i * 1.2, 72 - r * 12), iso(13.61, 1.2 + i * 1.2, 72 - r * 12), iso(13.61, 1.2 + i * 1.2, 68 - r * 12), iso(13.61, .5 + i * 1.2, 68 - r * 12)], r % 3 ? "#6fe0b4" : accent, { class: "led" }); });
        plant(add, 12.9, 10.8, 1.2); plant(add, 7.4, 10.8, 1);
      } },
    { id: "tests", name: "Laboratório", level: 2, accent: "#8ff0c4", tint: "#12332f", tiles: ["#1e4741", "#23504a"],
      spots: [{ at: [3.9, 4.2], face: 1, back: 1, act: "mix" }, { at: [6.9, 4.2], face: 1, back: 1, act: "mix" }, { at: [3.9, 8.2], face: 1, back: 1, act: "mix" }, { at: [9.8, 8.4], face: 1, back: 1, act: "tinker" }, { at: [1.8, 3.2], face: -1, back: 1, act: "watch" }, { at: [10.6, 4.4], face: 1, act: "tinker" }],
      build({ add, base, accent, rug }) {
        // bancadas de um lado, máquinas do outro, cada área no seu piso
        rug(2.2, 1.9, 6.2, 6.5, accent); rug(8.5, 1.6, 4.9, 6.4, "#ffd36e");
        for (const [x, y] of [[2.8, 2.6], [5.8, 2.6], [2.8, 6.6]]) add(x, y, 2.3, 1, (g) => {
          for (const [lx, ly] of [[.1, .1], [2.06, .1], [.1, .76], [2.06, .76]]) box(g, x + lx, y + ly, .12, .12, 0, 26, "#3c4260");
          box(g, x, y, 2.3, 1, 26, 6, "#cbb79a");
          for (let i = 0; i < 4; i++) { box(g, x + .2 + i * .52, y + .35, .26, .26, 32, 14, ["#8ff0c4", "#ff8fa3", "#ffd36e", "#86c8ff"][i]); box(g, x + .27 + i * .52, y + .42, .12, .12, 46, 9, "#e8f4f2"); disc(g, x + .33 + i * .52, y + .48, 60, 3, 3, "#fff", { class: "bubble-fx", opacity: 0 }); }
        });
        add(8.4, 2.4, 1.2, 1.2, (g) => { box(g, 8.4, 2.4, 1.2, 1.2, 0, 24, "#4e5877"); const arm = el("g", { class: "arm" }, g); box(arm, 8.9, 2.9, .22, .22, 24, 52, "#ffb27a"); box(arm, 8.9, 2.9, 1.5, .18, 72, 9, "#ffd36e"); box(arm, 10.2, 2.9, .18, .18, 54, 18, "#8d93ac"); });
        add(8.2, 6.4, 4.6, 1, (g) => { box(g, 8.2, 6.4, 4.6, 1, 0, 20, "#2f3a52"); for (let i = 0; i < 5; i++) box(g, 8.4 + i * .9, 6.65, .45, .45, 20, 18, "#e8d5c2", { class: "crate" }); });
        screen(add, 1.4, 38, 3.4, accent, "checks");
        onY(base, 10.8, 1.4, 50, 56, "#1b2036"); disc(base, 11.2, 0, 90, 10, 10, "#4a3340", { class: "red" }); disc(base, 11.8, 0, 70, 10, 10, "#8ff0c4", { class: "green" });
        plant(add, 12.9, 10.8, 1); plant(add, .5, 8.4, 1.2);
      } },
    { id: "review", name: "Revisão", level: 3, accent: "#ff8fa3", tint: "#391d30", tiles: ["#4a283d", "#533047"],
      spots: [{ at: [4.4, 6], face: 1, act: "inspect" }, { at: [8.6, 6], face: -1, act: "inspect" }, { at: [6.5, 8], face: 1, back: 1, act: "inspect" }, { at: [3, 3], face: -1, back: 1, act: "read" }, { at: [11, 3], face: 1, act: "tinker" }, { at: [1.6, 8.6], face: -1, back: 1, act: "draw" }],
      build({ add, base, accent, rug }) {
        // canto de leitura junto da estante e a mesa de revisão no centro
        rug(1.2, .7, 3.8, 2.8, "#b7a6ff"); rug(4.3, 4, 4.4, 4.2, accent);
        onY(base, 1.2, 3.4, 0, 118, "#6b4a45"); for (let r = 0; r < 3; r++) for (let i = 0; i < 12; i++) onY(base, 1.3 + i * .27, .2, 14 + r * 36, 22 + ((i + r) % 3) * 3, ["#ffb27a", "#8ff0c4", "#86c8ff", "#ff8fa3", "#b7a6ff"][(i + r) % 5]);
        add(5.2, 5, 2.6, 2, (g) => { box(g, 6.2, 5.7, .6, .6, 0, 22, "#4e5877"); disc(g, 6.5, 6, 28, 70, 35, "#b79ab0"); disc(g, 6.5, 6, 32, 52, 26, "#cbb2c6"); });
        add(5.9, 5.4, 1.2, 1.2, (g) => { const holo = el("g", { class: "holo" }, g); poly(holo, [iso(5.7, 6, 128), iso(7.3, 6, 128), iso(7.3, 6, 58), iso(5.7, 6, 58)], "#86c8ff33", { stroke: "#86c8ff", "stroke-width": 1.5 }); for (let i = 0; i < 7; i++) poly(holo, [iso(5.85, 6, 120 - i * 9), iso(6.3 + ((i * 41) % 9) / 10, 6, 120 - i * 9), iso(6.3 + ((i * 41) % 9) / 10, 6, 117 - i * 9), iso(5.85, 6, 117 - i * 9)], i % 3 === 0 ? "#ff8fa3" : "#8ff0c4", { class: "diff-line" }); disc(g, 6.5, 6, 36, 30, 12, "#86c8ff", { opacity: .35, class: "holo-base" }); }, false);
        add(11.6, 1, 2, 2, (g) => { box(g, 11.6, 1, 2, 2, 0, 96, "#8d93ac"); disc(g, 12.6, 3.02, 48, 24, 28, "#41475f"); disc(g, 12.6, 3.02, 48, 12, 15, accent, { class: "led" }); const [x, y] = iso(12.6, 3.02, 48); const wheel = el("g", { class: "wheel" }, g); for (const line of [[[x - 26, y], [x + 26, y]], [[x, y - 30], [x, y + 30]]]) el("polyline", { points: pts(line), fill: "none", stroke: "#e8ecf6", "stroke-width": 5 }, wheel); });
        screen(add, 5, 40, 3.2, accent, "bars");
        plant(add, 12.9, 10.8, 1.4); plant(add, .4, .4, 1.2); plant(add, 12.9, 7.6, 1);
      } },
    { id: "lounge", name: "Descanso", level: 4, accent: "#b7a6ff", tint: "#2c2144", tiles: ["#43305a", "#4b3764"],
      spots: [{ at: [1.8, 2.2], face: -1, back: 1, act: "arcade" }, { at: [1.8, 4], face: -1, back: 1, act: "arcade" }, { at: [5, 7.8], face: 1, act: "pingpong" }, { at: [8.6, 7.8], face: -1, act: "pingpong" }, { at: [7.8, 2.9], face: 1, act: "sofa", seat: .55 }, { at: [11.8, 4.6], face: 1, act: "coffee" }, { at: [4.4, 10.2], face: 1, act: "dance" }, { at: [5.8, 10.5], face: -1, act: "dance" }],
      build({ add, base, accent, rug }) {
        // TV e sofá, mesa de jogo no meio e a pista de dança perto do rádio
        rug(5.8, .8, 5.8, 3.6, accent); rug(4.6, 6.2, 4.4, 3.2, "#8ff0c4"); rug(2.8, 9.4, 4.2, 2.2, "#ff8fa3");
        for (let i = 0; i < 2; i++) { const y = 1.7 + i * 1.8; add(.2, y, .8, 1, (g) => { box(g, .2, y, .8, 1, 0, 80, i ? "#2f5f86" : "#5b3f86"); box(g, .99, y + .08, .04, .84, 44, 26, "#101527", { class: "arcade-screen" }); box(g, .98, y + .2, .3, .6, 33, 5, "#ff8fa3"); box(g, .99, y + .1, .05, .8, 72, 6, "#ffd36e", { class: "led" }); }); }
        add(5.7, 7.1, 2.2, 1.4, (g) => { for (const [lx, ly] of [[5.8, 7.2], [7.7, 7.2], [5.8, 8.3], [7.7, 8.3]]) box(g, lx, ly, .12, .12, 0, 24, "#3c4260"); box(g, 5.7, 7.1, 2.2, 1.4, 24, 5, "#2f7d68"); box(g, 6.77, 7.1, .06, 1.4, 29, 9, "#fdf6ec"); });
        sofa(add, 6.4, 1);
        add(12.7, 3.4, 1, 2.2, (g) => { box(g, 12.7, 3.4, 1, 2.2, 0, 34, "#8a6a70"); box(g, 12.6, 3.3, 1.2, 2.4, 34, 6, "#d3ac90"); stand(g, "coffee", 13.2, 4, 3.4, 44); stand(g, "books", 13.2, 5.2, 3, 42); for (let i = 0; i < 3; i++) disc(g, 13.2, 4, 90 + i * 4, 5, 5, "#fff", { class: "steam", opacity: 0 }); });
        add(2.6, 8.6, 1.2, .7, (g) => { box(g, 2.6, 8.6, 1.2, .7, 0, 44, "#8f5f86"); box(g, 2.75, 9.31, .9, .04, 20, 18, "#ffd36e", { class: "radio" }); });
        plant(add, 12.9, .6, 1.5); plant(add, 12.9, 10.8, 1.2);
      } },
    { id: "roof", name: "Terraço · entrega", level: 5, accent: "#ffd36e", tint: "#2a2438", tiles: ["#3d3850", "#454058"], open: true,
      spots: [{ at: [7.8, 4.6], face: 1, back: 1, act: "launch" }, { at: [10.4, 6.4], face: 1, back: 1, act: "tinker" }, { at: [2.6, 3.6], face: -1, back: 1, act: "watch" }, { at: [4, 10.6], face: 1, act: "wait" }, { at: [5.4, 10.6], face: -1, act: "wait" }],
      build({ add, base, accent, rug }) {
        // observatório no fundo, deque de descanso na frente
        rug(.6, .6, 4, 3.8, "#86c8ff"); rug(2.4, 5.6, 4.8, 5, "#c8955f");
        disc(base, 9, 3, 1, 90, 45, "#565070"); disc(base, 9, 3, 2, 62, 31, "#6b6385");
        add(8.5, 2.5, 1, 1, (g) => {
          const rocket = el("g", { class: "rocket" }, g);
          const [x, y] = iso(9, 3, 8);
          // a chama nasce embaixo do foguete e estica para baixo
          const flame = el("g", { class: "flame", opacity: 0 }, rocket);
          window.AtolSprites.put(flame, "flame", x, y + 34, 5);
          window.AtolSprites.put(rocket, "rocket", x, y + 6, 5.4);
        });
        add(3.8, .8, .3, .3, (g) => stand(g, "antenna", 3.95, .95, 5));
        add(11.2, 5.2, 1.4, 1, (g) => { stand(g, "console", 11.9, 5.7, 4.2); for (let i = 0; i < 4; i++) { const [cx, cy] = iso(11.3 + i * .36, 5.9, 50); el("rect", { x: cx, y: cy, width: 5, height: 5, fill: accent, class: "led raw" }, g); } });
        add(1.4, 1.2, .8, .8, (g) => { const dish = el("g", { class: "dish" }, g); stand(dish, "dish", 1.8, 1.6, 5); });
        add(3.2, 9.2, 2.6, .8, (g) => stand(g, "bench", 4.5, 9.7, 4.4));
        const hang = (i) => iso(.3 + i * 1.25, .1, 96 - Math.sin((i / 10) * Math.PI) * 22);
        el("polyline", { points: pts(Array.from({ length: 11 }, (_, i) => hang(i))), fill: "none", stroke: "#1c1426", "stroke-width": 3, class: "raw" }, base);
        for (const i of [0, 10]) el("polyline", { points: pts([iso(.3 + i * 1.25, .1, 26), hang(i)]), fill: "none", stroke: "#5a5470", "stroke-width": 5 }, base);
        for (let i = 0; i < 11; i++) { const [x, y] = hang(i); window.AtolSprites.put(base, "bulb", x, y + 24, 5, { class: "string-light" }, { y: ["#ffd36e", "#ff8fa3", "#8ff0c4", "#86c8ff"][i % 4] }); }
        plant(add, .5, 6, 1.6); plant(add, 12.9, 10.8, 1.4); plant(add, 12.9, .5, 1.8);
      } },
  ];

  const names = {
    lobby: { "3.4,2.4": "Balcão da recepção", "2,6.5": "Sofá de espera", "11.7,0.4": "Aquário", "0.3,3.4": "Máquina de café" },
    code: { "0.2,7.6": "Cafeteira", "12.7,0.4": "Servidor", "12.7,1.6": "Servidor" },
    tests: { "2.8,2.6": "Bancada de testes", "5.8,2.6": "Bancada de testes", "2.8,6.6": "Bancada de testes", "8.4,2.4": "Braço robótico", "8.2,6.4": "Esteira de pacotes" },
    review: { "5.2,5": "Mesa de revisão", "11.6,1": "Cofre da main" },
    lounge: { "5.7,7.1": "Mesa de pingue-pongue", "6.4,1": "Sofá", "12.7,3.4": "Cantinho do café", "2.6,8.6": "Rádio", "0.2,1.7": "Fliperama", "0.2,3.5": "Fliperama" },
    roof: { "8.5,2.5": "Foguete de entrega", "3.8,0.8": "Antena", "11.2,5.2": "Painel de lançamento", "1.4,1.2": "Parabólica", "3.2,9.2": "Banco" },
  };
  const nameOf = (room, item) => {
    const known = names[room][`${+item.x.toFixed(2)},${+item.y.toFixed(2)}`];
    if (known) return known;
    if (item.node.querySelector(".sprite-plant")) return "Planta";
    if (room === "code") return item.w > 2 ? "Mesa com computador" : "Cadeira";
    return "Móvel";
  };

  const extras = {
    lobby: [[.3, 1.6, .9, .9, "Máquina de lanches", "vending", 5.2], [.3, 5, .6, .6, "Bebedouro", "cooler", 5], [.4, 8.5, .6, .6, "Cabideiro", "coatrack", 4.2], [5.5, 7.2, 1.2, .7, "Mesinha de revistas", "mug", 3, 20], [11.2, 9.6, 1, .7, "Cama do Pingo", "catbed", 3.4], [12.6, 10, .5, .5, "Pote do Pingo", "bowl", 3] ],
    code: [[.3, 1.3, 1, 1, "Impressora", "printer", 3.8, 26], [.4, 2.8, .5, .5, "Lixeira", "bin", 3], [.3, 6.6, .6, .6, "Bebedouro", "cooler", 5], [2.8, 8.8, 1.2, .9, "Mesa da pizza", "pizza", 3.4, 26], [5.2, 9.4, 1, .8, "Pufe", "beanbag", 4], [12.9, 3.4, .6, .6, "Cacto", "cactus", 3.6], [3.2, 10.6, .9, .7, "Pato de borracha", "duck", 3.2, 22] ],
    tests: [[.3, .6, .5, .5, "Extintor", "extinguisher", 4], [.3, 4.4, 1, .8, "Microscópio", "microscope", 3.8, 28], [12.9, .5, .6, .6, "Cacto", "cactus", 3.6], [11.4, 9.2, 1.1, 1.1, "Caixa de amostras", "crate", 3.4], [.4, 6, .5, .5, "Lixeira", "bin", 3], [10, 9.8, 1, 1, "Caixa de peças", "crate", 3] ],
    review: [[.3, 1.4, .8, 1.6, "Arquivo de PRs", "books", 3.2, 52], [4.2, .8, .6, .6, "Luminária", "floorlamp", 4.4], [2, 1.4, 1, .9, "Poltrona", "beanbag", 4], [5.6, .4, 1, 1, "Globo", "globe", 4, 8], [12.8, 5.4, .6, .6, "Bebedouro", "cooler", 5], [.3, 8.1, 1.4, .8, "Mesa de anotações", "mug", 3, 26] ],
    lounge: [[9.8, .4, 1.8, .8, "Televisão", "tv", 5, 18], [10.2, 2.6, .9, .9, "Pufe azul", "beanbag", 4], [.3, 5.6, .9, .9, "Máquina de lanches", "vending", 5.2], [5, .5, .6, .6, "Luminária", "floorlamp", 4.4], [9.4, 10.4, 1, .7, "Cama do Pingo", "catbed", 3.4], [12.9, 7.6, .7, .7, "Cacto", "cactus", 3.6] ],
    roof: [[1.2, 3, .8, .8, "Telescópio", "telescope", 4.4], [3.6, 6.4, 2.2, 1.6, "Mesa com guarda-sol", "umbrella", 5.4], [11.2, 8.6, 1.1, 1.1, "Encomendas", "crate", 3.6], [12.3, 7.6, .8, .8, "Encomendas", "crate", 2.6], [12.4, 2.4, .4, .4, "Bandeira", "flag", 4.6], [.6, 8.2, .6, .6, "Cacto", "cactus", 3.6] ],
  };
  // o que fica pendurado na parede do fundo: [x ao longo dela, altura, desenho, escala]
  const hung = { lobby: [[10.9, 104, "clock", 4]], code: [[1.6, 100, "postits", 3.6], [4.2, 118, "clock", 3.6]], tests: [[2.2, 92, "postits", 3.4]], review: [[10.6, 108, "clock", 3.6]], lounge: [[2.2, 100, "clock", 3.6]] };
  const wooden = { printer: "#8a6a70", pizza: "#b9876b", microscope: "#cbb79a", duck: "#4e5877", books: "#6b7092", mug: "#d3ac90", globe: "#8a6040", tv: "#3c4260" };

  /* ---------- montagem ---------- */
  // A câmera de cada sala: três números que o GSAP move.
  function camera(frame) {
    const state = { x: 765, y: 452, s: 1.22 };
    const apply = () => frame.setAttribute("transform", `translate(${state.x.toFixed(2)} ${state.y.toFixed(2)}) scale(${state.s.toFixed(4)}) translate(-790 -435)`);
    const cam = { state };
    for (const key of Object.keys(state)) Object.defineProperty(cam, key, { enumerable: true, get: () => state[key], set: (value) => { state[key] = value; apply(); } });
    apply();
    return cam;
  }
  function gradient(defs, color) {
    const id = "glow-" + color.slice(1);
    if (!document.getElementById(id)) {
      const g = el("radialGradient", { id }, defs);
      el("stop", { offset: "0%", "stop-color": color, "stop-opacity": .85 }, g);
      el("stop", { offset: "100%", "stop-color": color, "stop-opacity": 0 }, g);
    }
    return `url(#${id})`;
  }
  // brilhos: telas, lâmpadas e máquinas de cada sala (x, y, altura, raio, cor)
  const shine = {
    lobby: [[4.6, 2.9, 60, 46, "#86c8ff"], [12.5, .9, 46, 70, "#58c6ff"], [4.6, 0, 100, 90, "#ffb27a"]],
    code: [0, 1, 2, 3, 4, 5].map((i) => [[3.55, 6.75, 9.95][i % 3] + .8, (i < 3 ? .9 : 4.5) + .5, 58, 62, "#86c8ff"]).concat([[0, 2.7, 80, 90, "#8ff0c4"], [13.5, 1.4, 50, 56, "#6fe0b4"]]),
    tests: [[4, 3.1, 52, 66, "#8ff0c4"], [7, 3.1, 52, 66, "#ff8fa3"], [4, 7.1, 52, 66, "#ffd36e"], [0, 3, 80, 90, "#8ff0c4"], [11.5, 0, 80, 40, "#8ff0c4"]],
    review: [[6.5, 6, 90, 110, "#86c8ff"], [0, 9, 78, 80, "#ff8fa3"], [12.6, 3, 48, 36, "#ff8fa3"]],
    lounge: [[1, 2.2, 56, 60, "#86c8ff"], [1, 4, 56, 60, "#ff8fa3"], [3.2, 9, 28, 36, "#ffd36e"]],
    roof: [[9, 3, 20, 100, "#ffd36e"], [11.9, 5.7, 40, 44, "#ffd36e"], [3.95, .95, 138, 24, "#ff8fa3"]],
  };
  function room(parent, spec) {
    const frame = el("g", { class: "frame-cam" }, parent);
    const cam = camera(frame);
    const group = el("g", { class: "room", "data-room": spec.id }, frame);
    const base = el("g", {}, group);
    // as bordas do piso viradas para a câmera
    const sides = { x0: [[0, 0], [0, D], [1, 0]], y0: [[0, 0], [W, 0], [0, 1]], xW: [[W, 0], [W, D], [-1, 0]], yD: [[0, D], [W, D], [0, -1]] };
    const back = Object.keys(sides).filter((key) => facing(...sides[key][2]));
    for (const [key, [from, to, inward]] of Object.entries(sides)) {
      if (back.includes(key)) continue;
      const [na] = spin(-inward[0], -inward[1]);
      poly(base, [iso(...from), iso(...to), iso(...to, -30), iso(...from, -30)], shade(spec.tint, na > 0 ? .8 : 1.15));
      el("polyline", { points: pts([iso(...from, -30), iso(...to, -30)]), fill: "none", stroke: spec.accent, "stroke-width": 3 }, base);
    }
    const tiles = el("g", { class: "tiles" }, base);
    for (let x = 0; x < W; x++) for (let y = 0; y < D; y++) poly(tiles, [iso(x, y), iso(x + 1, y), iso(x + 1, y + 1), iso(x, y + 1)], spec.tiles[(x + y) % 2], { stroke: "#00000022", class: "tile", "data-act": "tile", "data-x": x + .5, "data-y": y + .5 });
    // textura: um filete claro em cada ladrilho, como em mapa de pixel
    for (let x = 0; x < W; x++) for (let y = 0; y < D; y++) {
      const shift = (x * 7 + y * 5) % 4;
      el("polyline", { points: pts([iso(x + .18, y + .5 + shift * .06), iso(x + .5 + shift * .06, y + .18)]), stroke: "#ffffff", "stroke-width": 2.5, opacity: .09, fill: "none", "pointer-events": "none" }, tiles);
    }
    const walls = el("g", { class: "walls" }, base);
    for (const key of back) {
      const [from, to] = sides[key];
      const at = (t, z) => iso(from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t, z);
      if (spec.open) {
        el("polyline", { points: pts([at(0, 26), at(1, 26)]), stroke: "#8d93ac", "stroke-width": 4, fill: "none" }, walls);
        for (let i = 0; i <= 12; i++) el("polyline", { points: pts([at(i / 12, 0), at(i / 12, 26)]), stroke: "#6b6385", "stroke-width": 3 }, walls);
        continue;
      }
      const [va, vb] = spin(...sides[key][2]);
      const tone = va > vb ? 1.3 : 1.55;
      poly(walls, [at(0, 160), at(1, 160), at(1, 0), at(0, 0)], shade(spec.tint, tone), { class: "raw" });
      poly(walls, [at(0, 14), at(1, 14), at(1, 0), at(0, 0)], "#b98a5c");
      poly(walls, [at(0, 160), at(1, 160), at(1, 150), at(0, 150)], spec.accent, { opacity: .5 });
      // janelas: nas paredes sem enfeite próprio
      const plain = key === "xW" || key === "yD" || (key === "y0" && !["lobby"].includes(spec.id));
      if (plain) for (let i = 0; i < 3; i++) {
        if (key === "y0" && (spec.id === "review" || spec.id === "tests") && i === 2) continue;
        const start = key === "y0" ? (5 + i * 2.6) / W : .18 + i * .27, size = key === "y0" ? 1.8 / W : .14;
        const pane = (s0, w, z, h, fill, extra) => poly(walls, [at(start + size * s0, z + h), at(start + size * (s0 + w), z + h), at(start + size * (s0 + w), z), at(start + size * s0, z)], fill, extra);
        pane(0, 1, 62, 74, "#0e1730");
        for (let k = 0; k < 3; k++) { pane(.08 + k * .3, .23, 62, 18 + ((i * 29 + k * 41) % 36), "#243158"); pane(.15 + k * .3, .08, 70, 8, "#ffd08a", { class: "window-light" }); }
        pane(0, 1, 136, 5, spec.accent);
      }
    }
    // porta do elevador, na parede esquerda perto do canto da frente
    const lift = el("g", { class: "lift", "data-act": "lift" }, walls);
    if (spec.open) { box(lift, -1, 9.45, 1, 2.7, 0, 140, "#5a5873"); box(lift, -1.1, 9.35, 1.2, 2.9, 140, 8, spec.accent); }
    onX(lift, 9.65, 2.3, 0, 126, "#656d8a");
    onX(lift, 9.77, 2.06, 0, 114, "#131a2e");
    onX(lift, 9.77, 1.03, 0, 114, "#8189a3", { class: "door-a" });
    onX(lift, 10.8, 1.03, 0, 114, "#737b95", { class: "door-b" });
    onX(lift, 10.45, .7, 116, 8, spec.accent, { class: "lift-light" });

    const layer = el("g", { class: "layer" }, group);
    const items = [];
    const rugs = el("g", { class: "rugs", "pointer-events": "none" }, tiles);
    const rug = (x, y, w, d, color) => {
      const edge = (inset) => [iso(x + inset, y + inset), iso(x + w - inset, y + inset), iso(x + w - inset, y + d - inset), iso(x + inset, y + d - inset)];
      poly(rugs, edge(0), color, { opacity: .2 });
      poly(rugs, edge(.16), "none", { stroke: color, "stroke-width": 3, "stroke-dasharray": "9 6", opacity: .55 });
    };
    const shadows = el("g", { class: "shadows", "pointer-events": "none" }, tiles);
    const add = (x, y, w, d, draw, solid = true) => {
      const node = el("g", { class: "prop" }, layer);
      draw(node);
      // as peças de um móvel são pintadas de baixo para cima e de trás para a frente
      const parts = Array.from(node.children).filter((child) => child.dataset.z !== undefined);
      if (parts.length > 1) {
        const holes = parts.map((part) => { const hole = document.createComment(""); part.replaceWith(hole); return hole; });
        parts.sort((a, b) => a.dataset.z - b.dataset.z || a.dataset.depth - b.dataset.depth).forEach((part, i) => holes[i].replaceWith(part));
      }
      // tela virada para o outro lado não aparece
      if (!facing(0, 1)) node.querySelectorAll(".screen, .code-line, .radio, .door-a").forEach((face) => face.remove());
      const shadow = solid && poly(shadows, [iso(x + .1, y + .1), iso(x + w + .55, y + .25), iso(x + w + .7, y + d + .6), iso(x + .25, y + d + .55)], "#05020c", { opacity: .26, class: "shade" });
      items.push({ node, x, y, w, d, solid, shadow: shadow || null });
      return node;
    };
    spec.build({ add, rug, base: walls, accent: spec.accent });
    for (const [x, y, w, d, name, art, px, top] of extras[spec.id]) {
      // o que precisa de apoio ganha um móvel embaixo
      const node = add(x, y, w, d, (g) => {
        if (top && wooden[art]) box(g, x, y, w, d, 0, top, wooden[art]);
        stand(g, art, x + w / 2, y + d / 2, px, top && wooden[art] ? top : 0);
      }, art !== "bowl" && art !== "catbed");
      items.find((item) => item.node === node).label = name;
    }
    for (const [x, z, art, px] of hung[spec.id] ?? []) {
      const [cx, cy] = iso(x, 0, z);
      window.AtolSprites.put(walls, art, cx, cy + px * 5, px).parentNode.dataset.side = "y0";
    }
    // o que está preso numa parede que sumiu some junto
    const loose = Array.from(walls.querySelectorAll("text, .chalk, .string-light, polyline.raw"));
    for (const node of loose) { const side = node.classList.contains("chalk") ? "x0" : "y0"; (node.closest("g.sprite")?.parentNode ?? node).dataset.side = side; }
    for (const item of items) item.name = item.label ?? nameOf(spec.id, item);
    for (const node of group.querySelectorAll("[data-side]")) if (!back.includes(node.dataset.side)) node.remove();
    // tudo o que é objeto vira pixel art, como os sprites e os bonecos
    window.AtolPixel.apply(walls, { outline: false });
    for (const item of items) window.AtolPixel.apply(item.node);
    const air = el("g", { class: "air" }, group);
    // escuridão que só cobre a sala; os brilhos ficam por cima dela
    const top = spec.open ? 40 : 160;
    const night = poly(group, [iso(0, D, -30), iso(0, D, top), iso(0, 0, top), iso(W, 0, top), iso(W, D, -30)].concat([iso(W, D, -30)]), "#04020c", { class: "night", opacity: 0, "pointer-events": "none" });
    // o contorno acompanha o giro: os quatro cantos vistos como esquerda, fundo, direita e frente
    const corners = [[0, 0], [W, 0], [W, D], [0, D]];
    const edge = (axis, way) => corners.reduce((best, corner) => ((iso(...corner)[axis] - iso(...best)[axis]) * way > 0 ? corner : best));
    const [west, far, east, near] = [edge(0, -1), edge(1, -1), edge(0, 1), edge(1, 1)];
    night.setAttribute("points", pts([iso(...west, -30), iso(...west, top), iso(...far, top), iso(...east, top), iso(...east, -30), iso(...near, -30)]));
    group.insertBefore(night, air);
    const defs = el("defs", {}, group);
    // com as luzes acesas o brilho fica atrás dos móveis e dos bonecos (por cima, eles
    // pareciam transparentes); apagadas, um segundo jogo acende por cima da escuridão
    const glows = el("g", { class: "glows", "pointer-events": "none" });
    group.insertBefore(glows, layer);
    const halos = el("g", { class: "halos", "pointer-events": "none" }, air);
    for (const [x, y, z, r, color] of shine[spec.id]) {
      if ((x === 0 && !back.includes("x0")) || (y === 0 && !back.includes("y0"))) continue;
      const [cx, cy] = iso(x, y, z), shape = { cx, cy, rx: r, ry: r * .72, fill: gradient(defs, color) };
      el("ellipse", { class: "glow", ...shape, opacity: .3 }, glows);
      el("ellipse", { class: "halo", ...shape, opacity: 0 }, halos);
    }
    // a porta do elevador: "open" vai de 0 a 1 e cada folha encolhe para o seu batente,
    // acompanhando a parede em qualquer giro da sala
    let opened = 0, covering = 0;
    const leaves = [".door-a", ".door-b"].map((name) => group.querySelector(".lift " + name));
    const slide = {
      get cover() { return covering; },
      // quem entrou fica atrás das folhas enquanto elas fecham
      set cover(value) {
        covering = value;
        for (const leaf of leaves) if (leaf) {
          if (value > .5) layer.append(leaf); else lift.insertBefore(leaf, lift.lastChild);
        }
      },
      get open() { return opened; },
      set open(value) {
        opened = value;
        const [x0, y0] = iso(0, 9.77), [x1, y1] = iso(0, 11.83);
        if (Math.abs(x1 - x0) < 1) return;
        const slope = (y1 - y0) / (x1 - x0), size = 1 - .86 * value;
        for (const [leaf, edge] of [[leaves[0], x0], [leaves[1], x1]]) {
          leaf?.setAttribute("transform", `matrix(${size} ${(size - 1) * slope} 0 1 ${(1 - size) * edge} ${-(size - 1) * slope * edge})`);
        }
      },
    };
    // o vão da porta: quem está dentro só aparece por aqui
    const doorway = () => [iso(0, 9.77, 114), iso(0, 11.83, 114), iso(0, 11.83), iso(0, 9.77)];
    return { spec, node: group, frame, cam, layer, air, items, night, lift: slide, doorway, defs, actors: [] };
  }

  // onde um retângulo do chão fica, visto pela câmera (serve para a ordem de pintura)
  const footprint = (x, y, w, d) => {
    const corners = [[x, y], [x + w, y], [x + w, y + d], [x, y + d]].map((corner) => view(...corner));
    const xs = corners.map((c) => c[0]), ys = corners.map((c) => c[1]);
    return { x: Math.min(...xs), y: Math.min(...ys), w: Math.max(...xs) - Math.min(...xs), d: Math.max(...ys) - Math.min(...ys) };
  };

  return { rooms, room, turn, view, spin, facing, footprint, get angle() { return angle; }, iso, el, box, poly, pts, W, D, CENTER };
})();
